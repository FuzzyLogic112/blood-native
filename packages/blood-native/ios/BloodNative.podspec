require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', 'package.json')))

Pod::Spec.new do |s|
  s.name = 'BloodNative'
  s.version = package['version']
  s.summary = package['description']
  s.license = package['license']
  s.author = package['author']
  s.homepage = package['homepage']
  s.source = { git: package['homepage'] }
  s.platforms = { :ios => '17.0' }
  s.swift_version = '5.9'
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '*.{h,swift}'
  s.public_header_files = '*.h'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'EXCLUDED_ARCHS[sdk=iphonesimulator*]' => 'x86_64' }
  s.user_target_xcconfig = {
    'OTHER_LDFLAGS' => '$(inherited) "$(PODS_CONFIGURATION_BUILD_DIR)/BloodNative/libbloodapp.a"',
    'EXCLUDED_ARCHS[sdk=iphonesimulator*]' => 'x86_64'
  }
  s.script_phase = {
    :name => 'Build Blood',
    :script => 'bash "$PODS_TARGET_SRCROOT/build-blood.sh"',
    :execution_position => :before_compile,
    :always_out_of_date => '1'
  }
end
