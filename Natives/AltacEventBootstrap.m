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
        for (NSString *eventId in @[@"slime-out", @"extremo3"]) {
            NSString *folder = [[root stringByAppendingPathComponent:@"altac-events"] stringByAppendingPathComponent:eventId];
            NSDictionary *attributes = [files attributesOfItemAtPath:folder error:nil];
            if (attributes && ![attributes[NSFileType] isEqual:NSFileTypeSymbolicLink]) [files removeItemAtPath:folder error:nil];
        }
        NSMutableDictionary *profiles = PLProfiles.current.profiles;
        if (profiles[@"Slime Out"]) {
            [profiles removeObjectForKey:@"Slime Out"];
            if ([PLProfiles.current.selectedProfileName isEqualToString:@"Slime Out"] || !profiles[PLProfiles.current.selectedProfileName]) {
                NSString *other = profiles.allKeys.firstObject;
                if (other) PLProfiles.current.selectedProfileName = other;
            }
            [PLProfiles.current save];
        }
    } @catch (NSException *error) {
        NSLog(@"[Altac] Could not remove retired events: %@", error.reason);
    }
}

static void installAltacSmp(void) {
    // Altac SMP, bundled in the app (same files as the Android launcher). Fabric 0.19.5 for Minecraft 1.21.1.
    NSString *events = [NSBundle.mainBundle.bundlePath stringByAppendingPathComponent:@"altac-events"];
    NSString *assets = [events stringByAppendingPathComponent:@"altac-smp"];
    NSData *manifestBytes = [NSData dataWithContentsOfFile:[assets stringByAppendingPathComponent:@"event.json"]];
    requireAltac(manifestBytes.length > 0 && manifestBytes.length <= 2097152, @"Missing event metadata");
    NSDictionary *manifest = [NSJSONSerialization JSONObjectWithData:manifestBytes options:0 error:nil];
    requireAltac([manifest[@"schema"] intValue] == 1 && [manifest[@"id"] isEqual:@"altac-smp"], @"Invalid bundled event");
    NSString *version = @"fabric-loader-0.19.5-1.21.1";
    NSCharacterSet *invalid = [[NSCharacterSet characterSetWithCharactersInString:@"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-"] invertedSet];
    requireAltac(version.length > 0 && [version rangeOfCharacterFromSet:invalid].location == NSNotFound, @"Invalid Fabric version");
    NSData *fabric = [NSData dataWithContentsOfFile:[events stringByAppendingPathComponent:@"fabric-profile.json"]];
    requireAltac(fabric.length <= 2097152 && [altacHash(fabric) isEqual:@"900098014a0964843528b74e078b565f22e02c18778cdaceeecbf28f0f16c526"], @"Fabric checksum failed");
    NSDictionary *fabricProfile = [NSJSONSerialization JSONObjectWithData:fabric options:0 error:nil];
    requireAltac([fabricProfile[@"id"] isEqual:version] && [fabricProfile[@"inheritsFrom"] isEqual:manifest[@"minecraft"]], @"Wrong Fabric profile");
    NSString *root = [@(getenv("GAME_DIR")) stringByResolvingSymlinksInPath];
    NSString *game = altacPath(root, @"altac-events/altac-smp");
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
        if (![mod hasPrefix:@"altac-smp-menu-"] || ![mod hasSuffix:@".jar"] || [names containsObject:[@"mods/" stringByAppendingString:mod.lowercaseString]]) continue;
        requireAltac([NSFileManager.defaultManager removeItemAtPath:[mods stringByAppendingPathComponent:mod] error:nil], @"Cannot remove an old mod");
    }
    for (NSDictionary *entry in verified) {
        if ([entry[@"file"][@"mode"] isEqual:@"once"] && [NSFileManager.defaultManager fileExistsAtPath:entry[@"path"]]) continue;
        altacWrite(entry[@"bytes"], entry[@"path"]);
    }
    altacWrite(fabric, altacPath(root, [NSString stringWithFormat:@"versions/%@/%@.json", version, version]));
    NSString *name = @"Altac SMP";
    NSMutableDictionary *profile = [PLProfiles.current.profiles[name] mutableCopy] ?: NSMutableDictionary.dictionary;
    profile[@"name"] = name;
    profile[@"lastVersionId"] = version;
    profile[@"gameDir"] = @"./altac-events/altac-smp";
    profile[@"javaVersion"] = @"21";
    if (layout && !profile[@"defaultTouchCtrl"]) profile[@"defaultTouchCtrl"] = layout;
    PLProfiles.current.profiles[name] = profile;
    PLProfiles.current.selectedProfileName = name;
    [PLProfiles.current save];
}

void installAltacBundledEvent(void) {
    removeRetiredEvents();
    installAltacSmp();
}
