#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

/// Thin Objective-C++ wrapper so Swift can call the C++ solver core.
@interface BoggleSolverBridge : NSObject

/// Solves `board` (25 space-separated lowercase tiles) with the word list at
/// `dictionaryPath`. Returns @{ @"words": NSArray<NSString*>, @"paths":
/// NSArray<NSArray<NSNumber*>*> (tile indices per word), @"stats": NSDictionary }.
+ (nullable NSDictionary<NSString *, id> *)solveBoard:(NSString *)board
                                       dictionaryPath:(NSString *)dictionaryPath
                                                error:(NSError **)error
    NS_SWIFT_NAME(solve(board:dictionaryPath:));

@end

NS_ASSUME_NONNULL_END
