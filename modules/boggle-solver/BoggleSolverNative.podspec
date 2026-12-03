Pod::Spec.new do |s|
  s.name           = 'BoggleSolverNative'
  s.version        = '0.1.0'
  s.summary        = 'Big Boggle 5x5 solver (C++ core + Expo module)'
  s.description    = 'Native C++ Big Boggle solver exposed to JS via an Expo module.'
  s.author         = 'RealRottale1'
  s.homepage       = 'https://github.com/RealRottale1/BoggleApp'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # Swift module -> Objective-C++ bridge -> plain C++ core (cpp/, shared with
  # the Mac CLI/tests and, later, Android).
  s.source_files = ['ios/**/*.{h,mm,swift}', 'cpp/include/*.hpp', 'cpp/src/*.cpp']
  # Only the Objective-C header is visible to Swift; the C++ header stays private.
  s.public_header_files = 'ios/BoggleSolverBridge.h'
  s.private_header_files = 'cpp/include/*.hpp'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'CLANG_CXX_LANGUAGE_STANDARD' => 'c++17',
    'HEADER_SEARCH_PATHS' => '"$(PODS_TARGET_SRCROOT)/cpp/include"',
  }
end
