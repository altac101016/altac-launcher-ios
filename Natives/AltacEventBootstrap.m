#import "AltacEventBootstrap.h"
#import "PLProfiles.h"
#import <CommonCrypto/CommonDigest.h>

static void requireAltac(BOOL condition, NSString *reason) {
    if (!condition) @throw [NSException exceptionWithName:@"AltacEventSetup" reason:reason userInfo:nil];
}
static NSString *altacHash(NSData *data) {
    unsigned char digest[CC_SHA256_DIGEST_LENGTH];
    CC_SHA256(data.bytes, (CC_LONG)data.length, digest);
    NSMutableString *value = NSMutableString.string;
    for (int i = 0; i < CC_SHA256_DIGEST_LENGTH; i++) [value appendFormat:@"%02x", digest[i]];
    return value;
}
static NSString *altacPath(NSString *root, NSString *relative) {
    requireAltac([relative isKindOfClass:NSString.class] && relative.length > 0 && !relative.isAbsolutePath, @"Invalid event path");
    NSString *current = root;
    for (NSString *part in [relative componentsSeparatedByString:@"/"]) {
        requireAltac(part.length > 0 && ![part isEqual:@"."] && ![part isEqual:@".."] && ![part containsString:@"\\"] && ![part containsString:@":"], @"Unsafe event path");
        requireAltac(![@[@"host-access.json", @"altac-host-access.json", @"altac-event-access.json"] containsObject:part.lowercaseString], @"Private credential in event pack");
        current = [current stringByAppendingPathComponent:part];
        NSDictionary *attributes = [NSFileManager.defaultManager attributesOfItemAtPath:current error:nil];
        requireAltac(![attributes[NSFileType] isEqual:NSFileTypeSymbolicLink], @"Linked event file");
    }
    return current;
}
static void altacWrite(NSData *bytes, NSString *path) {
    NSError *error = nil;
    BOOL made = [NSFileManager.defaultManager createDirectoryAtPath:path.stringByDeletingLastPathComponent withIntermediateDirectories:YES attributes:nil error:&error];
    requireAltac(made, error.localizedDescription ?: @"Cannot create event directory");
    requireAltac([bytes writeToFile:path options:NSDataWritingAtomic error:&error], error.localizedDescription ?: @"Cannot write event file");
}
static void removeRetiredEvents(void) {
    @try {
        NSString *root = [@(getenv("GAME_DIR")) stringByResolvingSymlinksInPath];
        NSFileManager *files = NSFileManager.defaultManager;
        for (NSString *eventId in @[@"altac-smp", @"slime-out", @"extremo3"]) {
            NSString *folder = [[root stringByAppendingPathComponent:@"altac-events"] stringByAppendingPathComponent:eventId];
            NSDictionary *attributes = [files attributesOfItemAtPath:folder error:nil];
            if (attributes && ![attributes[NSFileType] isEqual:NSFileTypeSymbolicLink]) [files removeItemAtPath:folder error:nil];
        }
        NSMutableDictionary *profiles = PLProfiles.current.profiles;
        for (NSString *old in @[@"Slime Out", @"Altac SMP"]) {
            if (!profiles[old]) continue;
            [profiles removeObjectForKey:old];
            if ([PLProfiles.current.selectedProfileName isEqualToString:old] || !profiles[PLProfiles.current.selectedProfileName]) {
                NSString *other = profiles.allKeys.firstObject;
                if (other) PLProfiles.current.selectedProfileName = other;
            }
            [PLProfiles.current save];
        }
    } @catch (NSException *error) {
        NSLog(@"[Altac] Could not remove retired events: %@", error.reason);
    }
}

static void installHideAndSeek(void) {
    // Hide and Seek, bundled in the app (same files as the Android launcher). Fabric 0.19.5 for Minecraft 1.21.1.
    NSString *events = [NSBundle.mainBundle.bundlePath stringByAppendingPathComponent:@"altac-events"];
    NSString *assets = [events stringByAppendingPathComponent:@"hide-and-seek-betatest"];
    NSData *manifestBytes = [NSData dataWithContentsOfFile:[assets stringByAppendingPathComponent:@"event.json"]];
    requireAltac(manifestBytes.length > 0 && manifestBytes.length <= 2097152, @"Missing event metadata");
    NSDictionary *manifest = [NSJSONSerialization JSONObjectWithData:manifestBytes options:0 error:nil];
    requireAltac([manifest[@"schema"] intValue] == 1 && [manifest[@"id"] isEqual:@"hide-and-seek-betatest"], @"Invalid bundled event");
    NSString *version = @"fabric-loader-0.19.5-1.21.1";
    NSCharacterSet *invalid = [[NSCharacterSet characterSetWithCharactersInString:@"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-"] invertedSet];
    requireAltac(version.length > 0 && [version rangeOfCharacterFromSet:invalid].location == NSNotFound, @"Invalid Fabric version");
    NSData *fabric = [NSData dataWithContentsOfFile:[events stringByAppendingPathComponent:@"fabric-profile.json"]];
    requireAltac(fabric.length <= 2097152 && [altacHash(fabric) isEqual:@"900098014a0964843528b74e078b565f22e02c18778cdaceeecbf28f0f16c526"], @"Fabric checksum failed");
    NSDictionary *fabricProfile = [NSJSONSerialization JSONObjectWithData:fabric options:0 error:nil];
    requireAltac([fabricProfile[@"id"] isEqual:version] && [fabricProfile[@"inheritsFrom"] isEqual:manifest[@"minecraft"]], @"Wrong Fabric profile");
    NSString *root = [@(getenv("GAME_DIR")) stringByResolvingSymlinksInPath];
    NSString *game = altacPath(root, @"altac-events/hide-and-seek-betatest");
    NSArray *files = manifest[@"files"];
    requireAltac([files isKindOfClass:NSArray.class] && files.count <= 10000, @"Invalid event files");
    NSMutableSet *names = NSMutableSet.set;
    NSMutableArray *verified = NSMutableArray.array;
    NSUInteger total = 0;
    for (NSDictionary *file in files) {
        NSString *relative = file[@"path"];
        NSString *target = altacPath(game, relative);
        NSString *first = [relative componentsSeparatedByString:@"/"].firstObject;
        requireAltac([@[@"mods", @"config", @"defaultconfigs", @"resourcepacks", @"shaderpacks", @"scripts", @"kubejs", @"saves", @"options.txt", @"optionsof.txt", @"servers.dat"] containsObject:first], @"Unsupported event content");
        requireAltac(![names containsObject:relative.lowercaseString], @"Duplicate event content");
        [names addObject:relative.lowercaseString];
        long long size = [file[@"size"] longLongValue];
        requireAltac(size >= 0 && size <= 33554432 && (total += size) <= 67108864, @"Event exceeds native starter limit");
        NSData *bytes = [NSData dataWithContentsOfFile:altacPath([assets stringByAppendingPathComponent:@"files"], relative)];
        requireAltac(bytes != nil && bytes.length == size && [altacHash(bytes) isEqual:file[@"sha256"]], @"Event checksum failed");
        [verified addObject:@{@"file":file, @"path":target, @"bytes":bytes}];
    }
    // Touch buttons made for this event. Once: whoever moves the buttons keeps their own.
    NSString *layout = manifest[@"controls"][@"name"];
    if (layout) {
        requireAltac([layout isKindOfClass:NSString.class] && [layout rangeOfCharacterFromSet:invalid].location == NSNotFound && [layout hasSuffix:@".json"], @"Invalid controls");
        NSData *buttons = [NSData dataWithContentsOfFile:[assets stringByAppendingPathComponent:@"controls.json"]];
        requireAltac(buttons.length > 0 && buttons.length <= 1048576 && [altacHash(buttons) isEqual:manifest[@"controls"][@"sha256"]], @"Controls checksum failed");
        NSString *file = [NSString stringWithFormat:@"%s/controlmap/%@", getenv("AME_HOME"), layout];
        if (![NSFileManager.defaultManager fileExistsAtPath:file]) altacWrite(buttons, file);
    }
    // An update brings the new version of our own mod: the older one has to go, the game would not start with both.
    NSString *mods = [game stringByAppendingPathComponent:@"mods"];
    for (NSString *mod in [NSFileManager.defaultManager contentsOfDirectoryAtPath:mods error:nil]) {
        if (![mod hasPrefix:@"hide-and-seek-"] || ![mod hasSuffix:@".jar"] || [names containsObject:[@"mods/" stringByAppendingString:mod.lowercaseString]]) continue;
        requireAltac([NSFileManager.defaultManager removeItemAtPath:[mods stringByAppendingPathComponent:mod] error:nil], @"Cannot remove an old mod");
    }
    for (NSDictionary *entry in verified) {
        if ([entry[@"file"][@"mode"] isEqual:@"once"] && [NSFileManager.defaultManager fileExistsAtPath:entry[@"path"]]) continue;
        altacWrite(entry[@"bytes"], entry[@"path"]);
    }
    altacWrite(fabric, altacPath(root, [NSString stringWithFormat:@"versions/%@/%@.json", version, version]));
    NSString *name = @"Hide and Seek";
    NSMutableDictionary *profile = [PLProfiles.current.profiles[name] mutableCopy] ?: NSMutableDictionary.dictionary;
    profile[@"name"] = name;
    profile[@"lastVersionId"] = version;
    profile[@"gameDir"] = @"./altac-events/hide-and-seek-betatest";
    profile[@"javaVersion"] = @"21";
    if (layout && !profile[@"defaultTouchCtrl"]) profile[@"defaultTouchCtrl"] = layout;
    PLProfiles.current.profiles[name] = profile;
    PLProfiles.current.selectedProfileName = name;
    [PLProfiles.current save];
}

void installAltacBundledEvent(void) {
    removeRetiredEvents();
    installHideAndSeek();
}

// Laid out the way the PC launcher does it (alt-launcher/src/skins.cjs): the game's skin loader shows the skin, and the Altac SMP mod sends it to the server.
void installAltacSkin(NSString *username, BOOL slim, NSData *png) {
    NSCharacterSet *invalid = [[NSCharacterSet characterSetWithCharactersInString:@"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_"] invertedSet];
    requireAltac(username.length >= 3 && username.length <= 16 && [username rangeOfCharacterFromSet:invalid].location == NSNotFound, @"Invalid username");
    if (png) {
        const unsigned char head[] = {137, 80, 78, 71, 13, 10, 26, 10};
        const unsigned char *b = png.bytes;
        requireAltac(png.length >= 24 && png.length <= 1048576 && memcmp(b, head, 8) == 0, @"The skin is not a PNG");
        unsigned width = (unsigned)b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19], height = (unsigned)b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23];
        requireAltac(width == 64 && (height == 64 || height == 32), @"A skin is 64x64 or 64x32");
    }
    NSString *entry = @"AltacLauncherGuestSkin";
    NSString *root = [@(getenv("GAME_DIR")) stringByResolvingSymlinksInPath];
    NSString *file = altacPath(root, @"altac-events/hide-and-seek-betatest/CustomSkinLoader/CustomSkinLoader.json");
    NSData *old = [NSData dataWithContentsOfFile:file];
    id parsed = old ? [NSJSONSerialization JSONObjectWithData:old options:0 error:nil] : nil;
    NSMutableDictionary *config = [parsed isKindOfClass:NSDictionary.class] ? [parsed mutableCopy]
        : [@{@"loadlist": @[@{@"name": @"Mojang", @"type": @"MojangAPI"}], @"enableLogStdOut": @YES} mutableCopy];
    config[@"enableLocalProfileCache"] = @NO;
    NSMutableArray *list = NSMutableArray.array;
    if (png) {
        NSString *revision = [altacHash(png) substringToIndex:16];
        altacWrite(png, altacPath(root, [NSString stringWithFormat:@"altac-events/hide-and-seek-betatest/CustomSkinLoader/LocalSkin/skins/%@/%@.png", revision, username]));
        [list addObject:@{@"name": entry, @"type": @"Legacy", @"skin": [NSString stringWithFormat:@"LocalSkin/skins/%@/{USERNAME}.png", revision], @"model": slim ? @"slim" : @"default", @"checkPNG": @NO}];
    }
    NSArray *before = [config[@"loadlist"] isKindOfClass:NSArray.class] ? config[@"loadlist"] : @[];
    for (NSDictionary *row in before)
        if ([row isKindOfClass:NSDictionary.class] && ![row[@"name"] isEqual:entry]) [list addObject:row];
    config[@"loadlist"] = list;
    altacWrite([NSJSONSerialization dataWithJSONObject:config options:NSJSONWritingPrettyPrinted error:nil], file);
}
