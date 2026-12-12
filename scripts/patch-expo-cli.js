const fs = require('fs');
const path = require('path');

const targetFile = path.join(__dirname, '..', 'node_modules', '@expo', 'cli', 'build', 'src', 'start', 'server', 'metro', 'externals.js');

if (fs.existsSync(targetFile)) {
  let content = fs.readFileSync(targetFile, 'utf8');

  // Fix colon in folder names for Node 22+ on Windows
  if (!content.includes('.map((x) => x.replace(/^node:/, ""))')) {
    content = content.replace(
      `const NODE_STDLIB_MODULES = [
    "fs/promises",
    ...(_module.builtinModules || // @ts-expect-error
    (process.binding ? Object.keys(process.binding("natives")) : []) || []).filter((x)=>!/^_|^(internal|v8|node-inspect)\\/|\\//.test(x) && ![
            "sys"
        ].includes(x)
    ), 
].sort();`,
      `const NODE_STDLIB_MODULES = [
    "fs/promises",
    ...(_module.builtinModules || // @ts-expect-error
    (process.binding ? Object.keys(process.binding("natives")) : []) || [])
        .map((x) => x.replace(/^node:/, ""))
        .filter((x) => !/^_|^(internal|v8|node-inspect)\\/|\\//.test(x) && !x.includes(":") && ![
            "sys"
        ].includes(x)
    ), 
].filter((v, i, a) => a.indexOf(v) === i).sort();`
    );
  }

  if (!content.includes("if (moduleId.includes(':')) continue;")) {
    content = content.replace(
      'for (const moduleId of NODE_STDLIB_MODULES){',
      "for (const moduleId of NODE_STDLIB_MODULES){\n        if (moduleId.includes(':')) continue;"
    );
  }

  fs.writeFileSync(targetFile, content, 'utf8');
  console.log('[patch-expo-cli] Successfully verified & patched @expo/cli externals.js for Windows Node 22+ compatibility.');
}
