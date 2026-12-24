Pod::Spec.new do |s|
  s.name = 'Meter'
  s.version = '1.0.0'
  s.summary = 'Times an update until it is on the screen'
  s.license = 'MIT'
  s.author = 'Blood Native'
  s.homepage = 'https://github.com/erkamyaman/blood-native'
  s.source = { git: s.homepage }
  s.platforms = { :ios => '17.0' }
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
