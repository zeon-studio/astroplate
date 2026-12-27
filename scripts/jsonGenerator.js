import { slug as slugify } from "github-slugger";
import matter from "gray-matter";
import fs from "node:fs";
import path from "node:path";

const languagesPath = new URL("../src/config/language.json", import.meta.url);
const languages = JSON.parse(fs.readFileSync(languagesPath, "utf8"));

const JSON_FOLDER = "./.json";
const CONTENT_ROOT = "src/content";
const CONTENT_DEPTH = 3;
const BLOG_FOLDER = "blog";

// get data from markdown
const getData = (folder, groupDepth, langIndex = 0) => {
  const getPaths = languages
    .map((lang, index) => {
      const langFolder = lang.contentDir ? lang.contentDir : lang.languageCode;
      const dir = path.join(CONTENT_ROOT, folder, langFolder);
      return fs
        .readdirSync(dir)
        .filter(
          (filename) =>
            !filename.startsWith("-") &&
            (filename.endsWith(".md") || filename.endsWith(".mdx")),
        )
        .flatMap((filename) => {
          const filepath = path.join(dir, filename);
          const stats = fs.statSync(filepath);
          const isFolder = stats.isDirectory();

          if (isFolder) {
            return getData(filepath, groupDepth, index);
          } else {
            const file = fs.readFileSync(filepath, "utf-8");
            const { data, content } = matter(file);

            let slug;
            if (data.slug) {
              const slugParts = data.slug.split("/");
              slug =
                slugParts.length > 1
                  ? [BLOG_FOLDER, ...slugParts.slice(1)].join("/")
                  : `${BLOG_FOLDER}/${data.slug}`;
            } else {
              const slugParts = filepath
                .replace(/\.[^/.]+$/, "")
                .split(path.sep)
                .slice(CONTENT_DEPTH + 1)
                .map((part) => slugify(part));
              slug = `${BLOG_FOLDER}/${slugParts.join("/")}`;
            }
            data.slug = slug;
            const group = "blog";

            return {
              lang: languages[index].languageCode, // Set the correct language code dynamically
              group: group,
              slug: data.slug,
              frontmatter: data,
              content: content,
            };
          }
        });
    })
    .flat();

  // same rules as src/lib/contentParser.astro, hidden pages must not be searchable
  return getPaths.filter(
    ({ frontmatter }) =>
      !frontmatter.draft && !(new Date(frontmatter.date || 0) > new Date()),
  );
};

try {
  // create folder if it doesn't exist
  if (!fs.existsSync(JSON_FOLDER)) {
    fs.mkdirSync(JSON_FOLDER);
  }

  // create json files
  fs.writeFileSync(
    `${JSON_FOLDER}/posts.json`,
    JSON.stringify(getData(BLOG_FOLDER, 3)),
  );

  // merge json files for search
  const postsPath = new URL(`../${JSON_FOLDER}/posts.json`, import.meta.url);
  const posts = JSON.parse(fs.readFileSync(postsPath, "utf8"));
  const search = [...posts];
  fs.writeFileSync(`${JSON_FOLDER}/search.json`, JSON.stringify(search));
} catch (err) {
  console.error(err);
}
