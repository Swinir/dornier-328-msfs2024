"""Builds the module of the aircraft's systems from systems/ and puts it into the package.
Usage: python tools/build_systems.py [SDK]

SDK is the folder of the simulator's development kit that holds WASM/. Without it, MSFS2024_SDK names it, as the kit's
installer sets it. Only this needs the kit: the tests run without it, and the built module is kept in git. Needs Rust;
systems/rust-toolchain.toml says which.

The module is linked as the kit's own settings do it (WASM/vs/2022/Microsoft.Cpp.MSFS.Common.targets): against the
kit's C library, and with the functions that the simulator calls to look after the module's memory. The simulator's own
compiler is older than Rust's: it did not load a module with today's usual instructions. So this asks for those of the
first WebAssembly and the bulk memory of the kit, in Rust's own library too, which is why that is built here as well
(rust-src).

systems/built.txt then holds the sum of the sources and of the module, so that tests/systems_test.py sees when one is
out of date.
"""
import hashlib
import os
import pathlib
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
HOME = ROOT / "systems"
MODULE = ROOT / "project/PackageSources/SimObjects/Airplanes/Do328-110/common/wasm/do328.wasm"
BUILT = HOME / "built.txt"
TARGET = "wasm32-wasip1"
EXPORTS = ("malloc", "free", "__wasm_call_ctors", "mallinfo", "mchunkit_begin", "mchunkit_next", "get_pages_state",
           "mark_decommit_pages", "GetSimConnectVersion", "GetExtensionVersion", "GetExtensionVersionBuffer")


def sources():
    """One figure for everything the module is made from."""
    done = hashlib.sha256()
    names = [path for path in HOME.rglob("*") if path.suffix in (".rs", ".toml", ".lock")
             and "target" not in path.relative_to(HOME).parts]
    for path in sorted(names + [pathlib.Path(__file__).resolve()], key=lambda path: path.as_posix()):
        text = path.read_bytes().replace(b"\r\n", b"\n")
        done.update(path.relative_to(ROOT).as_posix().encode() + b"\n" + text)
    return done.hexdigest()


def flags(kit):
    """What rustc is told, and what it hands to the linker. No path of this computer stays in the module."""
    rust = subprocess.run(["rustc", "--print", "sysroot"], cwd=HOME, capture_output=True, text=True, check=True)
    library_sources = pathlib.Path(rust.stdout.strip()) / "lib/rustlib/src/rust"
    library = kit / "WASM/wasi-sysroot/lib" / "wasm32-wasi"
    linker = ["--export=" + name for name in EXPORTS] + [
        "--allow-undefined", "--export-table", "--gc-sections", "--compress-relocations",
        "-L%s" % library.as_posix(), "-lc",
        (library / "libclang_rt.builtins-wasm32.a").as_posix(), "-lc",
        (kit / "WASM/WasmVersions/MSFS_WasmVersions.a").as_posix()]
    return ["-Ctarget-cpu=mvp", "-Ctarget-feature=+bulk-memory,+mutable-globals", "-Clink-self-contained=no",
            "--remap-path-prefix=%s=." % ROOT, "--remap-path-prefix=%s=rust" % library_sources,
            *("-Clink-arg=" + one for one in linker)]


def main(args):
    kit = pathlib.Path(args[0] if args else os.environ.get("MSFS2024_SDK", ""))
    if not (kit / "WASM/wasi-sysroot").is_dir():
        print("no WASM/wasi-sysroot in %r: name the simulator's development kit" % str(kit))
        return 1
    settings = {**os.environ, "CARGO_ENCODED_RUSTFLAGS": "\x1f".join(flags(kit.resolve())),
                "RUSTC_BOOTSTRAP": "1"}      # stable Rust keeps -Z to itself without it
    subprocess.run(["cargo", "build", "--locked", "--release", "--package", "do328-sim", "--target", TARGET,
                    "-Zbuild-std=std,panic_abort"], cwd=HOME, env=settings, check=True)
    MODULE.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(HOME / "target" / TARGET / "release/do328.wasm", MODULE)
    module = MODULE.read_bytes()
    BUILT.write_text("%s sources\n%s module\n" % (sources(), hashlib.sha256(module).hexdigest()), newline="\n")
    print("%s: %d kB" % (MODULE.relative_to(ROOT).as_posix(), len(module) / 1000))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
