#!/bin/sh
for argument in "$@"; do
  case "$argument" in
    *.ll) sed -i.bak -e 's/getelementptr inbounds nuw /getelementptr inbounds /g' -e 's/getelementptr nuw /getelementptr /g' "$argument" ;;
  esac
done
exec "$BLOOD_NATIVE_CLANG" "$@"
