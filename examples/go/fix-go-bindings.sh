#!/bin/sh
# wit-bindgen 0.64 writes variant tags above 127 as int8 constants, which Go rejects. Same byte, signed form.
find "${1:-.}" -name '*.go' -exec perl -pi -e 's/\bint8\(int32\((\d+)\)\)/$1 > 127 && $1 < 256 ? "int8(int32(".($1-256)."))" : $&/ge' {} +
