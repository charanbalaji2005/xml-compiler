set -eu
cd .nova
curl -fsSL --retry 3 https://deb.debian.org/debian/dists/bookworm/main/binary-amd64/Packages.xz -o packages.xz
xz -dc packages.xz | awk '/^Package: /{want=($2 ~ /^(clang-16|libclang-cpp16|libllvm16|lld-16|libclang-common-16-dev|libz3-4|libtinfo6|libedit2|libffi8|libxml2|libbsd0|libmd0|libicu72)$/)} want && /^Filename: /{file=$2} want && /^SHA256: /{print file,$2}' > files
while read -r file sha; do
 curl -fsSL --retry 3 "https://deb.debian.org/debian/$file" -o package.deb
 echo "$sha  package.deb" | sha256sum -c -
 dpkg-deb -x package.deb .
done < files
rm packages.xz package.deb
export LD_LIBRARY_PATH="$PWD/usr/lib/x86_64-linux-gnu:$PWD/lib/x86_64-linux-gnu"
usr/lib/llvm-16/bin/clang --version
usr/lib/llvm-16/bin/wasm-ld --version
