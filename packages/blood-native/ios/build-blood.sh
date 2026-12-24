#!/bin/bash
set -e

project="$PODS_ROOT/../.."
[ -f "$PODS_ROOT/../.xcode.env" ] && . "$PODS_ROOT/../.xcode.env"
[ -f "$PODS_ROOT/../.xcode.env.local" ] && . "$PODS_ROOT/../.xcode.env.local"

target=ios-sim-arm64
[ "$PLATFORM_NAME" = "iphoneos" ] && target=ios-arm64

env -i HOME="$HOME" PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" BLOOD="$BLOOD" DEVELOPER_DIR="$DEVELOPER_DIR" \
  "${NODE_BINARY:-node}" "$PODS_TARGET_SRCROOT/../tools/build-native.mjs" \
  --project "$project" --target "$target" --out "$PODS_CONFIGURATION_BUILD_DIR/BloodNative"
