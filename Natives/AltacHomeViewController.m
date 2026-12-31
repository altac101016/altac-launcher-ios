#import <WebKit/WebKit.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
#import "AltacHomeViewController.h"
#import "AltacEventBootstrap.h"
#import "authenticator/BaseAuthenticator.h"
#import "AFNetworking.h"
#import "ALTServerConnection.h"
#import "CustomControlsViewController.h"
#import "LauncherPreferences.h"
#import "LauncherPreferencesViewController.h"
#import "MinecraftResourceDownloadTask.h"
#import "PLProfiles.h"
#import "ios_uikit_bridge.h"
#import "utils.h"

// Defined in LauncherNavigationController.h; the download task looks up Mojang versions in it.
extern NSMutableArray<NSDictionary *> *remoteVersionList;

static NSString *const AltacScheme = @"altac";
static NSString *const AltacSite = @"https://altac-launcher.literate-fenugreek.workers.dev";
static NSString *const AltacPlayable = @"hide-and-seek-betatest";   // the event on iPhone since 2026-12-30
static NSString *const AltacVersionId = @"fabric-loader-0.19.5-1.21.1";
static void *AltacProgressContext = &AltacProgressContext;

#pragma mark - Serves the bundled page as altac://app/... (so the page's 'self' rules and localStorage work)

@interface AltacAppScheme : NSObject <WKURLSchemeHandler>
@end

@implementation AltacAppScheme
- (void)webView:(WKWebView *)webView startURLSchemeTask:(id<WKURLSchemeTask>)task {
    NSString *root = [[NSBundle.mainBundle.bundlePath stringByAppendingPathComponent:@"altac-ui"] stringByStandardizingPath];
    NSString *relative = task.request.URL.path ?: @"/";
    NSString *full = [[root stringByAppendingPathComponent:relative] stringByStandardizingPath];
    BOOL isDirectory = NO;
    if (![full hasPrefix:[root stringByAppendingString:@"/"]] ||
        ![NSFileManager.defaultManager fileExistsAtPath:full isDirectory:&isDirectory] || isDirectory) {
        [task didFailWithError:[NSError errorWithDomain:NSURLErrorDomain code:NSURLErrorFileDoesNotExist userInfo:nil]];
        return;
    }
    NSData *data = [NSData dataWithContentsOfFile:full] ?: NSData.data;
    NSString *mime = [UTType typeWithFilenameExtension:full.pathExtension].preferredMIMEType ?: @"application/octet-stream";
    if ([full.pathExtension isEqualToString:@"js"]) mime = @"text/javascript";
    NSHTTPURLResponse *response = [[NSHTTPURLResponse alloc] initWithURL:task.request.URL statusCode:200 HTTPVersion:@"HTTP/1.1"
        headerFields:@{@"Content-Type": mime, @"Content-Length": @(data.length).stringValue, @"Cache-Control": @"no-cache"}];
    [task didReceiveResponse:response];
    [task didReceiveData:data];
    [task didFinish];
}
- (void)webView:(WKWebView *)webView stopURLSchemeTask:(id<WKURLSchemeTask>)task {
}
@end

#pragma mark - Home screen

@interface AltacHomeViewController () <WKScriptMessageHandlerWithReply, WKNavigationDelegate, WKUIDelegate>
@property(nonatomic) WKWebView *web;
@property(nonatomic) MinecraftResourceDownloadTask *task;
@property(nonatomic) BOOL observing;
@property(nonatomic) BOOL launching;
@end

@implementation AltacHomeViewController

- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor = [UIColor colorWithRed:0.04 green:0.04 blue:0.05 alpha:1];

    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    [config setURLSchemeHandler:[AltacAppScheme new] forURLScheme:AltacScheme];
    config.allowsInlineMediaPlayback = YES;
    config.mediaTypesRequiringUserActionForPlayback = WKAudiovisualMediaTypeNone;
    NSString *version = [NSString stringWithFormat:@"%@ (iOS%@)",
        [NSBundle.mainBundle objectForInfoDictionaryKey:@"CFBundleShortVersionString"] ?: @"1.0",
        [self buildNumber] > 0 ? [NSString stringWithFormat:@" build %ld", (long)[self buildNumber]] : @""];
    // The same window.AltacAndroid the Android app gives the page; every answer is a promise here.
    NSString *shim = [NSString stringWithFormat:@
        "window.AltacAndroid=(()=>{const h=window.webkit.messageHandlers.altac;"
        "const call=(m,...a)=>h.postMessage({m:m,a:a});"
        "return{version:()=>%@,"
        "play:(k,u,m)=>call('play',k,u,m),prepare:k=>call('prepare',k),openFolder:k=>call('openFolder',k),"
        "setSkin:(k,u,m,p)=>call('setSkin',k,u,m,p),"
        "usernameSkin:(id,u)=>call('usernameSkin',u).then(j=>window.altacAndroidReply(id,j),e=>window.altacAndroidReply(id,JSON.stringify({error:String(e)}))),"
        "openDownloadPage:()=>call('openDownloadPage'),saveText:(n,t)=>call('saveText',n,t),"
        "openControls:()=>call('openControls'),openGameSettings:()=>call('openGameSettings'),"
        "checkUpdate:id=>call('checkUpdate').then(j=>window.altacAndroidReply(id,j),e=>window.altacAndroidReply(id,JSON.stringify({error:String(e)})))};})();",
        [self jsString:version]];
    [config.userContentController addUserScript:[[WKUserScript alloc] initWithSource:shim injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    [config.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"altac"];

    self.web = [[WKWebView alloc] initWithFrame:self.view.bounds configuration:config];
    self.web.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
    self.web.navigationDelegate = self;
    self.web.UIDelegate = self;
    self.web.opaque = NO;
    self.web.backgroundColor = self.view.backgroundColor;
    self.web.scrollView.bounces = NO;
    self.web.scrollView.contentInsetAdjustmentBehavior = UIScrollViewContentInsetAdjustmentNever;
    [self.view addSubview:self.web];
    [self.web loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:@"altac://app/src/ui/index.html"]]];
}

- (BOOL)prefersHomeIndicatorAutoHidden { return YES; }
- (BOOL)prefersStatusBarHidden { return YES; }

- (NSInteger)buildNumber {
    NSString *text = [NSString stringWithContentsOfFile:[NSBundle.mainBundle.bundlePath stringByAppendingPathComponent:@"altac-build.txt"] encoding:NSUTF8StringEncoding error:nil];
    return [[text stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet] integerValue];
}

- (NSString *)jsString:(NSString *)value {
    NSData *data = [NSJSONSerialization dataWithJSONObject:@[value ?: @""] options:0 error:nil];
    NSString *array = [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];
    return [array substringWithRange:NSMakeRange(1, array.length - 2)];
}

- (void)sendProgress:(NSDictionary *)progress {
    NSData *data = [NSJSONSerialization dataWithJSONObject:progress options:0 error:nil];
    if (!data) return;
    NSString *json = [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];
    dispatch_async(dispatch_get_main_queue(), ^{
        [self.web evaluateJavaScript:[NSString stringWithFormat:@"window.altacAndroidProgress&&window.altacAndroidProgress(%@)", json] completionHandler:nil];
    });
}

#pragma mark Links stay in Safari, the page stays in the app

- (void)webView:(WKWebView *)webView decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))decisionHandler {
    NSURL *url = action.request.URL;
    if ([url.scheme isEqualToString:AltacScheme] || [url.scheme isEqualToString:@"about"] || [url.scheme isEqualToString:@"blob"] || [url.scheme isEqualToString:@"data"]) {
        decisionHandler(WKNavigationActionPolicyAllow);
        return;
    }
    if ([url.scheme isEqualToString:@"https"]) [UIApplication.sharedApplication openURL:url options:@{} completionHandler:nil];
    decisionHandler(WKNavigationActionPolicyCancel);
}

- (WKWebView *)webView:(WKWebView *)webView createWebViewWithConfiguration:(WKWebViewConfiguration *)configuration forNavigationAction:(WKNavigationAction *)action windowFeatures:(WKWindowFeatures *)features {
    NSURL *url = action.request.URL;
    if ([url.scheme isEqualToString:@"https"]) [UIApplication.sharedApplication openURL:url options:@{} completionHandler:nil];
    return nil;
}

- (void)webView:(WKWebView *)webView runJavaScriptAlertPanelWithMessage:(NSString *)message initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(void))completionHandler {
    UIAlertController *alert = [UIAlertController alertControllerWithTitle:@"Altac Launcher" message:message preferredStyle:UIAlertControllerStyleAlert];
    [alert addAction:[UIAlertAction actionWithTitle:@"OK" style:UIAlertActionStyleDefault handler:^(UIAlertAction *a) { completionHandler(); }]];
    [self presentViewController:alert animated:YES completion:nil];
}

- (void)webView:(WKWebView *)webView runJavaScriptConfirmPanelWithMessage:(NSString *)message initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(BOOL))completionHandler {
    UIAlertController *alert = [UIAlertController alertControllerWithTitle:@"Altac Launcher" message:message preferredStyle:UIAlertControllerStyleAlert];
    [alert addAction:[UIAlertAction actionWithTitle:@"Cancel" style:UIAlertActionStyleCancel handler:^(UIAlertAction *a) { completionHandler(NO); }]];
    [alert addAction:[UIAlertAction actionWithTitle:@"OK" style:UIAlertActionStyleDefault handler:^(UIAlertAction *a) { completionHandler(YES); }]];
    [self presentViewController:alert animated:YES completion:nil];
}

#pragma mark Calls from the page (window.AltacAndroid)

- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message replyHandler:(void (^)(id _Nullable, NSString * _Nullable))reply {
    NSDictionary *body = [message.body isKindOfClass:NSDictionary.class] ? message.body : @{};
    NSString *method = [body[@"m"] isKindOfClass:NSString.class] ? body[@"m"] : @"";
    NSArray *args = [body[@"a"] isKindOfClass:NSArray.class] ? body[@"a"] : @[];
    id (^arg)(NSUInteger) = ^id(NSUInteger i) { return i < args.count && args[i] != NSNull.null ? args[i] : nil; };
    NSString *(^text)(NSUInteger) = ^NSString *(NSUInteger i) { id v = arg(i); return [v isKindOfClass:NSString.class] ? v : nil; };

    if ([method isEqualToString:@"play"]) {
        reply([self playEvent:text(0) user:text(1) memory:[arg(2) intValue]], nil);
    } else if ([method isEqualToString:@"setSkin"]) {
        reply([self setSkin:text(3) model:text(2) user:text(1) event:text(0)], nil);
    } else if ([method isEqualToString:@"usernameSkin"]) {
        [self usernameSkin:text(0) done:^(NSString *json) { reply(json, nil); }];
    } else if ([method isEqualToString:@"prepare"]) {
        reply([self prepareEvent:text(0)], nil);
    } else if ([method isEqualToString:@"openFolder"]) {
        reply([self openFolder:text(0)], nil);
    } else if ([method isEqualToString:@"openDownloadPage"]) {
        [self openInstaller];
        reply(nil, nil);
    } else if ([method isEqualToString:@"saveText"]) {
        reply([self saveText:text(1) name:text(0)], nil);
    } else if ([method isEqualToString:@"openControls"]) {
        [self openControls];
        reply(nil, nil);
    } else if ([method isEqualToString:@"openGameSettings"]) {
        [self presentViewController:[LauncherPreferencesViewController new] animated:YES completion:nil];
        reply(nil, nil);
    } else if ([method isEqualToString:@"checkUpdate"]) {
        [self checkUpdate:^(NSString *json) { reply(json, nil); }];
    } else {
        reply(nil, @"Unknown call");
    }
}

- (NSString *)prepareEvent:(NSString *)key {
    if (![key isEqualToString:AltacPlayable]) return @"Coming soon. This event cannot be played yet. / Próximamente.";
    @try { installAltacBundledEvent(); }
    @catch (NSException *error) { return [NSString stringWithFormat:@"Event setup failed / Error al preparar el evento: %@", error.reason]; }
    return nil;
}

// The skin for the next game: a PNG as base64, or empty for none. Called right before play.
- (NSString *)setSkin:(NSString *)png model:(NSString *)model user:(NSString *)user event:(NSString *)key {
    if (![key isEqualToString:AltacPlayable]) return nil;
    if (png.length > 1500000) return @"The skin is too big. / La skin es demasiado grande.";
    NSData *bytes = png.length ? [[NSData alloc] initWithBase64EncodedString:png options:0] : nil;
    if (png.length && !bytes) return @"Broken picture. / Imagen dañada.";
    @try { installAltacSkin(user, [model isEqualToString:@"slim"], bytes); }
    @catch (NSException *error) { return [@"The skin could not be set: " stringByAppendingString:error.reason ?: @""]; }
    return nil;
}

// The skin of the Minecraft account with this name, as JSON: found, model, png.
- (void)usernameSkin:(NSString *)user done:(void (^)(NSString *json))done {
    void (^answer)(NSDictionary *) = ^(NSDictionary *value) {
        NSString *json = [[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:value options:0 error:nil] encoding:NSUTF8StringEncoding];
        dispatch_async(dispatch_get_main_queue(), ^{ done(json); });
    };
    NSDictionary *failed = @{@"error": @"Could not load the username skin. / No se pudo cargar la skin del nombre."}, *none = @{@"found": @NO};
    NSRegularExpression *valid = [NSRegularExpression regularExpressionWithPattern:@"^[A-Za-z0-9_]{3,16}$" options:0 error:nil];
    if (user.length == 0 || [valid numberOfMatchesInString:user options:0 range:NSMakeRange(0, user.length)] != 1) { answer(failed); return; }
    NSData *(^get)(NSString *, NSInteger *) = ^NSData *(NSString *address, NSInteger *status) {
        __block NSData *result = nil; __block NSInteger code = 0;
        dispatch_semaphore_t wait = dispatch_semaphore_create(0);
        NSURLRequest *request = [NSURLRequest requestWithURL:[NSURL URLWithString:address] cachePolicy:NSURLRequestReloadIgnoringLocalCacheData timeoutInterval:8];
        [[NSURLSession.sharedSession dataTaskWithRequest:request completionHandler:^(NSData *data, NSURLResponse *response, NSError *error) {
            code = [response isKindOfClass:NSHTTPURLResponse.class] ? ((NSHTTPURLResponse *)response).statusCode : 0;
            result = code == 200 && data.length <= 1048576 ? data : nil;
            dispatch_semaphore_signal(wait);
        }] resume];
        dispatch_semaphore_wait(wait, DISPATCH_TIME_FOREVER);
        *status = code;
        return result;
    };
    NSDictionary *(^object)(NSData *) = ^NSDictionary *(NSData *data) {
        id value = data ? [NSJSONSerialization JSONObjectWithData:data options:0 error:nil] : nil;
        return [value isKindOfClass:NSDictionary.class] ? value : nil;
    };
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
        NSInteger code = 0;
        @try {
            NSString *account = object(get([@"https://api.minecraftservices.com/minecraft/profile/lookup/name/" stringByAppendingString:user], &code))[@"id"];
            if (!account) { answer(code == 404 || code == 204 ? none : failed); return; }
            NSDictionary *profile = object(get([@"https://sessionserver.mojang.com/session/minecraft/profile/" stringByAppendingString:account], &code));
            if (!profile) { answer(failed); return; }
            for (NSDictionary *property in profile[@"properties"]) {
                if (![property[@"name"] isEqual:@"textures"]) continue;
                NSDictionary *skin = object([[NSData alloc] initWithBase64EncodedString:property[@"value"] options:0])[@"textures"][@"SKIN"];
                NSURL *at = skin ? [NSURL URLWithString:skin[@"url"]] : nil;
                if (!at) break;
                if (![at.host isEqualToString:@"textures.minecraft.net"] || ![at.path hasPrefix:@"/texture/"]) { answer(failed); return; }
                NSData *png = get([@"https://textures.minecraft.net" stringByAppendingString:at.path], &code);
                if (!png) { answer(failed); return; }
                answer(@{@"found": @YES, @"model": [skin[@"metadata"][@"model"] isEqual:@"slim"] ? @"slim" : @"default", @"png": [png base64EncodedStringWithOptions:0]});
                return;
            }
            answer(none);
        } @catch (NSException *error) { answer(failed); }
    });
}

- (NSString *)playEvent:(NSString *)key user:(NSString *)user memory:(int)memory {
    if (self.task || self.launching) return @"The game is already starting. / El juego ya se está iniciando.";
    NSString *problem = [self prepareEvent:key];
    if (problem) return problem;
    NSRegularExpression *valid = [NSRegularExpression regularExpressionWithPattern:@"^[A-Za-z0-9_]{3,16}$" options:0 error:nil];
    if (user.length == 0 || [valid numberOfMatchesInString:user options:0 range:NSMakeRange(0, user.length)] != 1)
        return @"Use 3–16 letters, numbers, or underscores. / Usa 3–16 letras, números o guiones bajos.";
    if ([user.lowercaseString isEqualToString:@"altac101016"]) return @"That username is reserved. / Ese nombre está reservado.";

    // Guest account, like the PC launcher: a local account with the chosen name becomes the current one.
    __block BOOL saved = NO;
    [[[LocalAuthenticator alloc] initWithInput:user] loginWithCallback:^(id status, BOOL success) { saved = success; }];
    if (!saved) return @"Could not save the guest account. / No se pudo guardar la cuenta de invitado.";
    setPrefObject(@"internal.selected_account", user);

    // Voice chat: on once by itself (iOS asks for the microphone at the first word). The switch in the settings stays the player's.
    if ([key isEqualToString:AltacPlayable] && ![NSUserDefaults.standardUserDefaults boolForKey:@"AltacVoiceChat"]) {
        [NSUserDefaults.standardUserDefaults setBool:YES forKey:@"AltacVoiceChat"];
        setPrefBool(@"video.allow_microphone", YES);
    }

    // Memory from the launcher settings (GB, 0 = automatic), never more than 60% of the phone's RAM.
    if (memory > 0) {
        int cap = (int)(NSProcessInfo.processInfo.physicalMemory / 1048576 * 0.6);
        setPrefObject(@"java.allocated_memory", @(MIN(memory * 1024, cap)));
    }

    [self sendProgress:@{@"phase": @"minecraft", @"message": @"Minecraft 1.21.1 + Fabric"}];
    [self loadVersionList:^(NSString *error) {
        if (error) {
            [self sendProgress:@{@"phase": @"error", @"message": [@"Could not reach Mojang. Check your internet. / No se pudo conectar con Mojang. " stringByAppendingString:error]}];
            return;
        }
        [self startDownload];
    }];
    return nil;
}

- (void)loadVersionList:(void (^)(NSString *error))done {
    if (remoteVersionList.count > 2) { done(nil); return; }
    remoteVersionList = @[
        @{@"id": @"latest-release", @"type": @"release"},
        @{@"id": @"latest-snapshot", @"type": @"snapshot"}
    ].mutableCopy;
    [[AFHTTPSessionManager manager] GET:@"https://piston-meta.mojang.com/mc/game/version_manifest_v2.json" parameters:nil headers:nil progress:nil
        success:^(NSURLSessionTask *task, NSDictionary *response) {
            [remoteVersionList addObjectsFromArray:response[@"versions"]];
            setPrefObject(@"internal.latest_version", response[@"latest"]);
            done(nil);
        } failure:^(NSURLSessionTask *task, NSError *error) {
            done(error.localizedDescription ?: @"");
        }];
}

- (void)startDownload {
    self.task = [MinecraftResourceDownloadTask new];
    __weak AltacHomeViewController *weakSelf = self;
    self.task.handleError = ^{
        dispatch_async(dispatch_get_main_queue(), ^{
            [weakSelf stopObserving];
            weakSelf.task = nil;
            [weakSelf sendProgress:@{@"phase": @"error", @"message": @"Minecraft could not be prepared. / No se pudo preparar Minecraft."}];
            UIApplication.sharedApplication.idleTimerDisabled = NO;
        });
    };
    UIApplication.sharedApplication.idleTimerDisabled = YES;
    MinecraftResourceDownloadTask *task = self.task;
    dispatch_async(dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT, 0), ^{
        [task downloadVersion:@{@"id": AltacVersionId, @"type": @"custom"}];
        dispatch_async(dispatch_get_main_queue(), ^{
            if (weakSelf.task != task) return;
            [task.progress addObserver:weakSelf forKeyPath:@"fractionCompleted" options:NSKeyValueObservingOptionInitial context:AltacProgressContext];
            weakSelf.observing = YES;
        });
    });
}

- (void)stopObserving {
    if (self.observing && self.task) [self.task.progress removeObserver:self forKeyPath:@"fractionCompleted" context:AltacProgressContext];
    self.observing = NO;
}

- (void)observeValueForKeyPath:(NSString *)keyPath ofObject:(id)object change:(NSDictionary *)change context:(void *)context {
    if (context != AltacProgressContext) {
        [super observeValueForKeyPath:keyPath ofObject:object change:change context:context];
        return;
    }
    // Same as LauncherNavigationController: textProgress follows the download and says when it is finished.
    MinecraftResourceDownloadTask *task = self.task;
    if (!task) return;
    double fraction = task.progress.fractionCompleted;
    NSProgress *textProgress = task.textProgress;
    textProgress.completedUnitCount = (int64_t)(task.progress.totalUnitCount * fraction);
    BOOL finished = textProgress.finished;
    dispatch_async(dispatch_get_main_queue(), ^{
        if (!self.task || self.launching) return;
        if (!finished) {
            [self sendProgress:@{@"phase": @"minecraft", @"message": [NSString stringWithFormat:@"Minecraft 1.21.1 + Fabric · %d%%", (int)(fraction * 100)],
                                 @"current": @((int)(fraction * 1000)), @"total": @1000}];
            return;
        }
        NSDictionary *metadata = self.task.metadata;
        [self stopObserving];
        self.task = nil;
        UIApplication.sharedApplication.idleTimerDisabled = NO;
        if (!metadata) {
            [self sendProgress:@{@"phase": @"error", @"message": @"Minecraft could not be prepared. / No se pudo preparar Minecraft."}];
            return;
        }
        self.launching = YES;
        [self sendProgress:@{@"phase": @"launch", @"message": @"Slime Out"}];
        [self invokeAfterJITEnabled:^{
            UIKit_launchMinecraftSurfaceVC(self.view.window, metadata);
        }];
    });
}

// Same steps as LauncherNavigationController: Java needs JIT on iPhone.
- (void)invokeAfterJITEnabled:(void (^)(void))handler {
    BOOL hasTrollStoreJIT = getEntitlementValue(@"jb.pmap_cs.custom_trust");
    if (isJITEnabled(false)) {
        [ALTServerManager.sharedManager stopDiscovering];
        handler();
        return;
    } else if (hasTrollStoreJIT) {
        NSURL *jitURL = [NSURL URLWithString:[NSString stringWithFormat:@"apple-magnifier://enable-jit?bundle-id=%@", NSBundle.mainBundle.bundleIdentifier]];
        [UIApplication.sharedApplication openURL:jitURL options:@{} completionHandler:nil];
    } else if (getPrefBool(@"debug.debug_skip_wait_jit")) {
        handler();
        return;
    } else if (@available(iOS 17.4, *)) {
        NSString *scriptDataString = @"";
        if (DeviceHasJITFlags(JIT_FLAG_FORCE_MIRRORED | JIT_FLAG_HAS_TXM)) {
            NSData *scriptData = [NSData dataWithContentsOfFile:[NSBundle.mainBundle.bundlePath stringByAppendingPathComponent:@"UniversalJIT26.js"]];
            scriptDataString = [@"&script-data=" stringByAppendingString:[scriptData base64EncodedStringWithOptions:0]];
        }
        [UIApplication.sharedApplication openURL:[NSURL URLWithString:[NSString stringWithFormat:@"stikjit://enable-jit?bundle-id=%@&pid=%d%@", NSBundle.mainBundle.bundleIdentifier, getpid(), scriptDataString]] options:@{} completionHandler:nil];
    } else {
        [UIApplication.sharedApplication openURL:[NSURL URLWithString:[NSString stringWithFormat:@"sidestore://sidejit-enable?pid=%d", getpid()]] options:@{} completionHandler:nil];
    }

    [self sendProgress:@{@"phase": @"launch", @"message": @"Waiting for JIT · Turn on JIT for Altac Launcher (SideStore / StikDebug) / Activa JIT"}];
    UIAlertController *alert = [UIAlertController alertControllerWithTitle:localize(@"launcher.wait_jit.title", nil)
        message:hasTrollStoreJIT ? localize(@"launcher.wait_jit_trollstore.message", nil) : localize(@"launcher.wait_jit.message", nil)
        preferredStyle:UIAlertControllerStyleAlert];
    [self presentViewController:alert animated:YES completion:nil];
    dispatch_async(dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT, 0), ^{
        while (!isJITEnabled(false)) usleep(1000 * 200);
        dispatch_async(dispatch_get_main_queue(), ^{
            [alert dismissViewControllerAnimated:YES completion:handler];
        });
    });
}

#pragma mark Other options

// Update button: hand the newest build to the app that installed this one, so it only needs one tap there.
// TrollStore build → TrollStore; otherwise SideStore, then AltStore; if none opens, the download page.
- (void)openInstaller {
    NSString *release = @"https://github.com/altac101016/altac-launcher-ios/releases/latest/download/";
    BOOL trollStore = getEntitlementValue(@"jb.pmap_cs.custom_trust");
    NSString *file = [release stringByAppendingString:trollStore ? @"Altac-Launcher-iOS-trollstore.tipa" : @"Altac-Launcher-iOS.ipa"];
    NSString *encoded = [file stringByAddingPercentEncodingWithAllowedCharacters:NSCharacterSet.alphanumericCharacterSet];
    NSMutableArray<NSURL *> *targets = [NSMutableArray new];
    if (trollStore) [targets addObject:[NSURL URLWithString:[@"apple-magnifier://install?url=" stringByAppendingString:encoded]]];
    [targets addObject:[NSURL URLWithString:[@"sidestore://install?url=" stringByAppendingString:encoded]]];
    [targets addObject:[NSURL URLWithString:[@"altstore://install?url=" stringByAppendingString:encoded]]];
    [targets addObject:[NSURL URLWithString:[AltacSite stringByAppendingString:@"/#download"]]];
    [self openFirstOf:targets];
}

- (void)openFirstOf:(NSArray<NSURL *> *)targets {
    if (targets.count == 0) return;
    NSArray<NSURL *> *rest = [targets subarrayWithRange:NSMakeRange(1, targets.count - 1)];
    [UIApplication.sharedApplication openURL:targets.firstObject options:@{} completionHandler:^(BOOL opened) {
        if (!opened) dispatch_async(dispatch_get_main_queue(), ^{ [self openFirstOf:rest]; });
    }];
}

- (NSString *)openFolder:(NSString *)key {
    if (![key isEqualToString:AltacPlayable]) return @"This event has no files on iPhone yet. / Este evento aún no tiene archivos en iPhone.";
    NSString *problem = [self prepareEvent:key];
    if (problem) return problem;
    NSString *folder = [[@(getenv("GAME_DIR")) stringByResolvingSymlinksInPath] stringByAppendingPathComponent:@"altac-events/hide-and-seek-betatest"];
    NSString *encoded = [folder stringByAddingPercentEncodingWithAllowedCharacters:NSCharacterSet.URLPathAllowedCharacterSet];
    NSURL *files = [NSURL URLWithString:[@"shareddocuments://" stringByAppendingString:encoded]];
    [UIApplication.sharedApplication openURL:files options:@{} completionHandler:^(BOOL opened) {
        if (opened) return;
        UIAlertController *alert = [UIAlertController alertControllerWithTitle:@"Altac Launcher"
            message:@"Open the Files app › On My iPhone › Altac Launcher › altac-events.\nAbre Archivos › En mi iPhone › Altac Launcher › altac-events."
            preferredStyle:UIAlertControllerStyleAlert];
        [alert addAction:[UIAlertAction actionWithTitle:@"OK" style:UIAlertActionStyleDefault handler:nil]];
        [self presentViewController:alert animated:YES completion:nil];
    }];
    return nil;
}

- (NSString *)saveText:(NSString *)text name:(NSString *)name {
    NSString *file = name.lastPathComponent;
    if (file.length == 0 || [file hasPrefix:@"."] || text == nil) return @"Nothing to save.";
    NSString *path = [NSTemporaryDirectory() stringByAppendingPathComponent:file];
    NSError *error = nil;
    if (![text writeToFile:path atomically:YES encoding:NSUTF8StringEncoding error:&error]) return error.localizedDescription ?: @"Could not save the file.";
    UIDocumentPickerViewController *picker = [[UIDocumentPickerViewController alloc] initForExportingURLs:@[[NSURL fileURLWithPath:path]] asCopy:YES];
    picker.modalPresentationStyle = UIModalPresentationFormSheet;
    [self presentViewController:picker animated:YES completion:nil];
    return nil;
}

- (void)openControls {
    CustomControlsViewController *vc = [[CustomControlsViewController alloc] init];
    vc.modalPresentationStyle = UIModalPresentationOverFullScreen;
    vc.setDefaultCtrl = ^(NSString *name) { setPrefObject(@"control.default_ctrl", name); };
    vc.getDefaultCtrl = ^{ return getPrefObject(@"control.default_ctrl"); };
    [self presentViewController:vc animated:YES completion:nil];
}

// Compares this app's build number with the newest GitHub release ("... build N").
- (void)checkUpdate:(void (^)(NSString *json))done {
    NSInteger current = [self buildNumber];
    NSString *(^answer)(NSDictionary *) = ^NSString *(NSDictionary *value) {
        NSData *data = [NSJSONSerialization dataWithJSONObject:value options:0 error:nil];
        return [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];
    };
    NSString *currentText = current > 0 ? [NSString stringWithFormat:@"iOS build %ld", (long)current] : @"iOS dev";
    NSMutableURLRequest *request = [NSMutableURLRequest requestWithURL:[NSURL URLWithString:@"https://api.github.com/repos/altac101016/altac-launcher-ios/releases/latest"]];
    [request setValue:@"application/vnd.github+json" forHTTPHeaderField:@"Accept"];
    request.timeoutInterval = 15;
    [[NSURLSession.sharedSession dataTaskWithRequest:request completionHandler:^(NSData *data, NSURLResponse *response, NSError *error) {
        NSDictionary *release = data ? [NSJSONSerialization JSONObjectWithData:data options:0 error:nil] : nil;
        NSString *title = [release isKindOfClass:NSDictionary.class] && [release[@"name"] isKindOfClass:NSString.class] ? release[@"name"] : nil;
        NSRegularExpression *pattern = [NSRegularExpression regularExpressionWithPattern:@"build (\\d+)" options:0 error:nil];
        NSTextCheckingResult *match = title ? [pattern firstMatchInString:title options:0 range:NSMakeRange(0, title.length)] : nil;
        NSString *json;
        if (!match) {
            json = answer(@{@"error": error.localizedDescription ?: @"Could not check for updates. / No se pudo buscar actualizaciones."});
        } else {
            NSInteger latest = [[title substringWithRange:[match rangeAtIndex:1]] integerValue];
            json = answer(@{@"available": @(current > 0 && latest > current),
                            @"version": [NSString stringWithFormat:@"iOS build %ld", (long)latest],
                            @"currentVersion": currentText});
        }
        dispatch_async(dispatch_get_main_queue(), ^{ done(json); });
    }] resume];
}

@end
