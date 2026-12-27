export const oldestSdkMajor = 10

// csharp-ls ships for one .NET major per release, so each SDK major maps to the
// language server built for it. An SDK newer than every entry reuses the newest one.
export function selectToolchain(table, sdkVersion) {
  const sdkMajor = Number(/^(\d+)\./.exec(sdkVersion || '')?.[1])
  if (!Number.isSafeInteger(sdkMajor)) throw Error('Unrecognized .NET SDK version: ' + sdkVersion)
  const known = Object.keys(table).map(Number).filter(Number.isSafeInteger).sort((a, b) => a - b)
  if (!known.length) throw Error('The C# toolchain table is empty.')
  if (sdkMajor < known[0]) throw Error('C# for Orca needs the .NET ' + known[0] + ' SDK or later. Found ' + sdkVersion + '.')
  const knownMajor = known.filter(major => major <= sdkMajor).at(-1)
  return {
    sdkMajor,
    sdkVersion,
    knownMajor,
    bestEffort: sdkMajor > knownMajor,
    framework: 'net' + sdkMajor + '.0',
    csharpLs: table[knownMajor],
    csharpLsFramework: 'net' + knownMajor + '.0',
  }
}
