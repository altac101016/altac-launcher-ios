#import <Foundation/Foundation.h>
void installAltacBundledEvent(void);
/// The player's skin for the next game (png nil: none). Throws an NSException when something is wrong with it.
void installAltacSkin(NSString *username, BOOL slim, NSData *png);
