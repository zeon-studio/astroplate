import fs from "node:fs";
import path from "node:path";

const CONTENT_DIR = "src/content";
const SCHEMA_DIR = ".sitepins/schema";
const CONFIG_DIR = "src/config";
const I18N_DIR = "src/i18n";
const LANGUAGE_FILE = path.join(CONFIG_DIR, "language.json");

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

const { default_language } = readJson(
  path.join(CONFIG_DIR, "config.json"),
).settings;
const languages = readJson(LANGUAGE_FILE);
const defaultLanguage = languages.find(
  ({ languageCode }) => languageCode === default_language,
);

if (!defaultLanguage) {
  console.error(
    `[multilang] nothing was changed. The default language "${default_language}" is missing in ${LANGUAGE_FILE}`,
  );
  process.exit(1);
}

const getSubfolders = (directory) =>
  fs.existsSync(directory)
    ? fs
        .readdirSync(directory, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join(directory, entry.name))
    : [];

const collections = getSubfolders(CONTENT_DIR);
const schemas = getSubfolders(SCHEMA_DIR);

// everything that belongs to the other languages
const deletions = languages
  .filter((language) => language !== defaultLanguage)
  .flatMap(({ languageCode, contentDir }) => {
    const folder = contentDir || languageCode;
    return [
      ...collections.map((collection) => path.join(collection, folder)),
      ...schemas.map((schema) => path.join(schema, `${folder}.json`)),
      path.join(CONFIG_DIR, `menu.${languageCode}.json`),
      path.join(I18N_DIR, `${languageCode}.json`),
    ];
  })
  .filter((file) => fs.existsSync(file));

fs.writeFileSync(
  LANGUAGE_FILE,
  `${JSON.stringify([defaultLanguage], null, 2)}\n`,
);
for (const file of deletions) {
  fs.rmSync(file, { recursive: true });
  console.log(`[multilang] deleted ${file}`);
}
console.log(`[multilang] done. Only "${default_language}" is left`);
