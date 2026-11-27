declare const require: (mod: string) => any;
declare const __dirname: string;

const fs = require('fs');
const path = require('path');
import { lightTheme, darkTheme } from './themes';

function getAllSourceFiles(dir: string, fileList: string[] = []): string[] {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      getAllSourceFiles(filePath, fileList);
    } else if (
      (file.endsWith('.ts') || file.endsWith('.tsx')) &&
      !filePath.includes(`${path.sep}shared${path.sep}theme${path.sep}`)
    ) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

describe('Theme & Design System Audit', () => {
  const srcRoot = path.resolve(__dirname, '../../');

  it('contains zero hardcoded hex color literals outside of theme definition files', () => {
    const sourceFiles = getAllSourceFiles(srcRoot);
    expect(sourceFiles.length).toBeGreaterThan(20);

    const hexPattern = /#([0-9a-fA-F]{3,8})\b/g;
    const violations: { file: string; matches: string[] }[] = [];

    for (const filePath of sourceFiles) {
      const content = fs.readFileSync(filePath, 'utf-8');
      const matches = content.match(hexPattern);
      if (matches && matches.length > 0) {
        violations.push({
          file: path.relative(srcRoot, filePath),
          matches,
        });
      }
    }

    expect(violations).toEqual([]);
  });

  it('contains zero raw rgb/rgba color literals outside of theme definition files', () => {
    const sourceFiles = getAllSourceFiles(srcRoot);
    const rgbPattern = /\brgba?\([^)]+\)/g;
    const violations: { file: string; matches: string[] }[] = [];

    for (const filePath of sourceFiles) {
      const content = fs.readFileSync(filePath, 'utf-8');
      const matches = content.match(rgbPattern);
      if (matches && matches.length > 0) {
        violations.push({
          file: path.relative(srcRoot, filePath),
          matches,
        });
      }
    }

    expect(violations).toEqual([]);
  });

  it('guarantees key parity between light and dark theme colors', () => {
    const lightKeys = Object.keys(lightTheme.colors).sort();
    const darkKeys = Object.keys(darkTheme.colors).sort();

    expect(lightKeys).toEqual(darkKeys);
    expect(lightKeys.length).toBeGreaterThan(15);
  });

  it('verifies all theme colors are valid hex codes or allowed css formats', () => {
    const validColor = (val: string) =>
      val === 'transparent' ||
      /^#([0-9a-fA-F]{3,8})$/.test(val) ||
      /^rgba?\([^)]+\)$/.test(val);

    for (const [key, val] of Object.entries(lightTheme.colors)) {
      expect({ key, valid: validColor(val) }).toEqual({
        key,
        valid: true,
      });
    }

    for (const [key, val] of Object.entries(darkTheme.colors)) {
      expect({ key, valid: validColor(val) }).toEqual({
        key,
        valid: true,
      });
    }
  });

  it('guarantees key parity for spacing and typography across themes', () => {
    expect(Object.keys(lightTheme.spacing)).toEqual(
      Object.keys(darkTheme.spacing),
    );
    expect(Object.keys(lightTheme.radii)).toEqual(Object.keys(darkTheme.radii));
    expect(Object.keys(lightTheme.typography)).toEqual(
      Object.keys(darkTheme.typography),
    );
  });
});
