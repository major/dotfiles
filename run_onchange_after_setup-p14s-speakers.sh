#!/usr/bin/env bash
set -euo pipefail
umask 077

# Regenerate Lenovo's tuning locally instead of publishing the derived files.
# https://github.com/antoinecellerier/speaker-tuning-to-easyeffects/issues/171
version=2026.11.1
source_sha=30479a7745c9155a9474d4192d665fc262956806076729154df2d79cb85e3bb8
driver_sha=f227cb2d11ab71e89d80be7c549ca1b8a6d9f1d7b8cb0cf4818d9ea4cdee6b3c
# Fingerprints of the working filter, with its config path normalized to the sandbox.
conf_sha=c15e72d28392b12bec91b420eb207d956dc61dad3e8f3ad287f1641358741387
impulse_sha=6919b46d9128218980a45d2e318dc428e93af8e8b8aba1746049819b9e9f26b5
preset=Dolby_Dynamic_Balanced
config_dir="$HOME/.config/pipewire/pipewire.conf.d"
sandbox_dir=/p14s-home/.config/pipewire/pipewire.conf.d
conf="$config_dir/$preset.conf"
impulse="$config_dir/$preset.irs"

# Report a prerequisite or refusal without leaving an active partial filter.
fail() {
  printf '⚠️ P14s speaker setup: %s\n' "$*" >&2
  exit 1
}

# Check an exact fingerprint without printing transient filenames on success.
verify_sha() {
  printf '%s  %s\n' "$1" "$2" | sha256sum --check --status
}

[[ "$(hostname -s)" == legolas ]] || exit 0
[[ "$EUID" != 0 ]] || fail 'Run chezmoi as your normal user.'
[[ "${XDG_CONFIG_HOME:-$HOME/.config}" == "$HOME/.config" ]] ||
  fail 'This recipe expects XDG_CONFIG_HOME to be ~/.config.'
[[ "$HOME" =~ ^/[a-zA-Z0-9_./-]+$ && "$(realpath -e -- "$HOME")" == "$HOME" ]] ||
  fail 'This recipe expects a canonical home directory path.'

for dir in "$HOME/.config" "$HOME/.config/pipewire" "$config_dir"; do
  [[ ! -L "$dir" ]] || fail "Refusing symlinked directory: $dir"
  [[ ! -e "$dir" || -d "$dir" ]] || fail "Not a directory: $dir"
done
[[ ! -L "$conf" && ! -L "$impulse" ]] || fail 'Refusing a symlinked filter file.'
if [[ -f "$conf" && -s "$conf" && -f "$impulse" && -s "$impulse" ]]; then
  exit 0
fi
[[ ! -e "$conf" && ! -e "$impulse" ]] || fail 'Partial filter install; restore or remove both files first.'

[[ -r /sys/class/dmi/id/product_name && "$(< /sys/class/dmi/id/product_name)" == 21X0* ]] &&
  [[ "$(< /sys/class/dmi/id/product_version)" == 'ThinkPad P14s Gen 7 AMD' ]] ||
  fail 'This recipe only supports the ThinkPad P14s Gen 7 AMD (21X0).'
shopt -s nullglob
matched=false
for codec in /proc/asound/card*/codec*; do
  card=$(basename -- "$(dirname -- "$codec")")
  if grep -ixq 'Vendor Id: 0x10ec0257' "$codec" &&
    grep -ixq 'Subsystem Id: 0x17aa5144' "$codec" &&
    [[ "$(readlink -f "/sys/class/sound/$card/device")" == */0000:c4:00.6 ]]; then
    matched=true
    break
  fi
done
"$matched" || fail 'The expected ALC257 speaker codec and PCI address were not found.'

packages=(bubblewrap curl innoextract python3-numpy python3-scipy
  pipewire-utils pipewire-module-filter-chain-lv2 lsp-plugins-lv2)
rpm -q "${packages[@]}" >/dev/null ||
  fail "Install the Fedora dependencies first: sudo dnf install ${packages[*]}"

mkdir -p -- "$config_dir"
stage=$(mktemp -d "$config_dir/.p14s-speakers.XXXXXXXX")

# Roll back only our own impulse if the config was never published.
cleanup() {
  if [[ "$impulse" -ef "$stage/out/$preset.irs" && ! "$conf" -ef "$stage/install.conf" ]]; then
    rm -f -- "$impulse"
  fi
  rm -rf -- "$stage"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
mkdir -- "$stage/inputs" "$stage/out"

# Fetch only over HTTPS and reject changes before extracting either download.
download() {
  curl -q --fail --silent --show-error --location --proto '=https' --proto-redir '=https' \
    --max-time 60 --max-filesize "$4" --output "$stage/inputs/$1" "$2"
  verify_sha "$3" "$stage/inputs/$1" || fail "Checksum mismatch: $1"
}
download source.tar.gz "https://codeload.github.com/antoinecellerier/speaker-tuning-to-easyeffects/tar.gz/refs/tags/v$version" "$source_sha" 8388608
download lenovo.exe 'https://download.lenovo.com/pccbbs/mobiles/r38ra12w.exe' "$driver_sha" 67108864

# The converter cannot inspect the live session here. Verify its exact known-good
# output below and let PipeWire load it the next time it starts.
(
  ulimit -v 1048576 -f 65536 -t 45
  timeout --kill-after=5s 60s bwrap --unshare-all --unshare-user --disable-userns --die-with-parent \
    --new-session --clearenv --setenv PATH /usr/bin --setenv HOME /p14s-home \
    --setenv OPENBLAS_NUM_THREADS 1 --ro-bind /usr /usr --symlink usr/lib64 /lib64 \
    --symlink usr/bin /bin --ro-bind /usr/lib/os-release /etc/os-release \
    --dev /dev --proc /proc --size 134217728 --tmpfs /tmp \
    --ro-bind "$stage/inputs" /inputs --bind "$stage/out" "$sandbox_dir" \
    --chdir /tmp /usr/bin/bash -euo pipefail -c '
      tar -xzf /inputs/source.tar.gz
      name=DEV_0257_SUBSYS_17AA5144_PCI_SUBSYS_514417AA.xml
      innoextract --silent -I "$name" -d tuning /inputs/lenovo.exe
      xml=$(find /tmp/tuning -type f -name "$name" -print -quit)
      test -n "$xml"
      cd "speaker-tuning-to-easyeffects-$1"
      python3 dolby_to_pipewire.py "$xml" --profile dynamic --variant balanced \
        --target-sink alsa_output.pci-0000_c4_00.6.HiFi__Speaker__sink \
        --speaker-port-hook off --no-validate --no-activate --no-color
    ' p14s-speakers "$version"
) >"$stage/generator.log" 2>&1 || {
  tail -n 20 "$stage/generator.log" >&2
  fail 'Isolated filter generation failed; nothing was installed.'
}

for file in "$stage/out/$preset.conf" "$stage/out/$preset.irs"; do
  [[ ! -L "$file" && -f "$file" && -s "$file" && "$(stat -c %s -- "$file")" -le 65536 ]] ||
    fail 'Expected a small, regular file from the converter.'
done
verify_sha "$conf_sha" "$stage/out/$preset.conf" &&
  verify_sha "$impulse_sha" "$stage/out/$preset.irs" ||
  fail 'The generated files do not match the verified profile.'

sed "s|$sandbox_dir/|$config_dir/|g" "$stage/out/$preset.conf" >"$stage/install.conf"
spa-json-dump "$stage/install.conf" >/dev/null || fail 'The resulting PipeWire config is invalid.'

# Hard-link without overwriting. Publish the config last so PipeWire cannot
# see it until the impulse exists.
ln -T -- "$stage/out/$preset.irs" "$impulse"
ln -T -- "$stage/install.conf" "$conf"
printf '✅ P14s speaker tuning installed. It will load the next time PipeWire starts.\n'
