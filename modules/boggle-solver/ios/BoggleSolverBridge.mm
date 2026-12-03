#import "BoggleSolverBridge.h"

#import <mach/mach.h>

#include "boggle_solver.hpp"

// Current memory footprint of the whole app (what iOS uses for its memory
// limits), in MB.
static double appFootprintMB() {
  task_vm_info_data_t info;
  mach_msg_type_number_t count = TASK_VM_INFO_COUNT;
  if (task_info(mach_task_self(), TASK_VM_INFO, (task_info_t)&info, &count) != KERN_SUCCESS) {
    return -1;
  }
  return info.phys_footprint / (1024.0 * 1024.0);
}

@implementation BoggleSolverBridge

+ (nullable NSDictionary<NSString *, id> *)solveBoard:(NSString *)board
                                       dictionaryPath:(NSString *)dictionaryPath
                                                error:(NSError **)error {
  double footprintBefore = appFootprintMB();
  boggle::SolveResult r =
      boggle::solve(std::string(board.UTF8String), std::string(dictionaryPath.fileSystemRepresentation));
  double footprintAfter = appFootprintMB();

  if (!r.ok) {
    if (error) {
      *error = [NSError errorWithDomain:@"BoggleSolver"
                                   code:1
                               userInfo:@{NSLocalizedDescriptionKey : @(r.error.c_str())}];
    }
    return nil;
  }

  NSMutableArray<NSString *> *words = [NSMutableArray arrayWithCapacity:r.words.size()];
  for (const std::string &w : r.words) {
    [words addObject:[[NSString alloc] initWithBytes:w.data()
                                              length:w.size()
                                            encoding:NSASCIIStringEncoding]];
  }

  NSMutableArray<NSArray<NSNumber *> *> *paths = [NSMutableArray arrayWithCapacity:r.paths.size()];
  for (const auto &path : r.paths) {
    NSMutableArray<NSNumber *> *tiles = [NSMutableArray arrayWithCapacity:path.size()];
    for (unsigned char t : path) [tiles addObject:@(t)];
    [paths addObject:tiles];
  }

  const boggle::SolveStats &s = r.stats;
  return @{
    @"words" : words,
    @"paths" : paths,
    @"stats" : @{
      @"loadMs" : @(s.loadMs),
      @"buildMs" : @(s.buildMs),
      @"dfsMs" : @(s.dfsMs),
      @"totalMs" : @(s.loadMs + s.buildMs + s.dfsMs),
      @"dictionaryBytes" : @(s.dictionaryBytes),
      @"wordsInTrie" : @(s.wordsInTrie),
      @"trieNodes" : @(s.trieNodes),
      @"trieBytes" : @(s.trieBytes),
      @"appFootprintBeforeMB" : @(footprintBefore),
      @"appFootprintAfterMB" : @(footprintAfter),
    },
  };
}

@end
