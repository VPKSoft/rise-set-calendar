/**
 * Initializes a project created from the PWA template: the application name, description, copyright, icon,
 * URLs and package name. Optionally applies the GitHub repository settings (rebase merging only, `develop` as the
 * default branch and the branch ruleset of `.github/rulesets/develop.json`).
 *
 * Run `npm run initialize` for interactive questions, or pass the values as options (see `--help`).
 * Runs on Node.js 24+ without a build step (Node strips the TypeScript types).
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

/** The project root: the parent of the scripts folder. */
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** The name of the template, used to tell whether a value is still the template's own. */
const templateRepositoryName = "pwa-template-react-antd-biome-i18next-styled-fa";

type IconCredit = { author: string; source: string; url: string };

type AppConfig = {
    name: string;
    shortName: string;
    description: string;
    themeColor: string;
    backgroundColor: string;
    copyrightHolder: string;
    copyrightYears: string;
    authorUrl: string;
    repositoryUrl: string;
    appUrl: string;
    icon: string;
    iconCredit: IconCredit | null;
};

type Repository = { owner: string; name: string };

const help = `Initializes the project created from the PWA template.

Usage: npm run initialize -- [options]

Without options the script asks for each value (press Enter to accept the default shown in brackets).

Options:
  --name <text>              The application name (title, About dialog, PWA manifest)
  --short-name <text>        The short name for the home screen (default: the name)
  --description <text>       A one-line description
  --package-name <name>      The npm package name (default: the repository or folder name)
  --holder <text>            The copyright holder (LICENSE and the About dialog)
  --years <text>             The copyright years, e.g. 2025-2026 (default: the current year)
  --repository <owner/name>  The GitHub repository (default: from the git remote "origin")
  --author-url <url>         The author's URL (default: https://github.com/<owner>)
  --app-url <url>            Where the app is hosted (default: the GitHub Pages URL)
  --icon <path>              A square SVG or PNG image (512×512 px or larger) for the app icons
  --icon-author <text>       Credit for an icon made by someone else: the author
  --icon-source <text>       ... the name of the site the icon comes from
  --icon-url <url>           ... the URL of the icon
  --theme-color <#rrggbb>    The PWA theme color
  --background-color <#hex>  The PWA splash screen background color
  --setup-github             Also apply the GitHub repository settings, the branch ruleset and GitHub Pages (needs the gh CLI
                             and the "develop" branch pushed to GitHub)
  --keep-script              Keep this script and the "initialize" npm script afterwards
  -y, --yes                  Do not ask; use the options and the defaults
  -h, --help                 Show this help
`;

const { values: options } = parseArgs({
    options: {
        name: { type: "string" },
        "short-name": { type: "string" },
        description: { type: "string" },
        "package-name": { type: "string" },
        holder: { type: "string" },
        years: { type: "string" },
        repository: { type: "string" },
        "author-url": { type: "string" },
        "app-url": { type: "string" },
        icon: { type: "string" },
        "icon-author": { type: "string" },
        "icon-source": { type: "string" },
        "icon-url": { type: "string" },
        "theme-color": { type: "string" },
        "background-color": { type: "string" },
        "setup-github": { type: "boolean", default: false },
        "keep-script": { type: "boolean", default: false },
        yes: { type: "boolean", short: "y", default: false },
        help: { type: "boolean", short: "h", default: false },
    },
    strict: true,
});

const readText = (path: string) => readFileSync(join(root, path), "utf8");

const writeText = (path: string, text: string) => writeFileSync(join(root, path), text.replace(/\r\n/g, "\n"));

const readJson = <T>(path: string): T => JSON.parse(readText(path)) as T;

const writeJson = (path: string, value: unknown) => writeText(path, `${JSON.stringify(value, null, 4)}\n`);

/** Runs a program (git, gh: no shell, so the arguments need no quoting) and returns its trimmed output, or `null`. */
const run = (command: string, args: string[], input?: string): string | null => {
    const result = spawnSync(command, args, { cwd: root, encoding: "utf8", input });
    if (result.status !== 0) {
        return null;
    }
    return result.stdout.trim();
};

/** Gets the GitHub repository of the git remote "origin", if there is one. */
const getRemoteRepository = (): Repository | null => {
    const url = run("git", ["remote", "get-url", "origin"]);
    const match = url?.match(/github\.com[/:]([^/]+)\/(.+?)(?:\.git)?\/?$/);
    return match ? { owner: match[1], name: match[2] } : null;
};

/** Parses `owner/name` or a GitHub URL. */
const parseRepository = (value: string): Repository | null => {
    const match = value.trim().match(/^(?:https?:\/\/github\.com\/)?([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/);
    return match ? { owner: match[1], name: match[2] } : null;
};

/** Turns `my-cool-app` into `My Cool App`. */
const toTitle = (value: string) =>
    value
        .split(/[-_.\s]+/)
        .filter(part => part.length > 0)
        .map(part => part[0].toUpperCase() + part.slice(1))
        .join(" ");

/** Turns a name into a valid npm package name. */
const toPackageName = (value: string) =>
    value
        .toLowerCase()
        .replace(/[^a-z0-9._~-]+/g, "-")
        .replace(/^[-._]+|-+$/g, "");

const packageNamePattern = /^(?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;
const colorPattern = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const prompt = options.yes || !stdin.isTTY ? null : createInterface({ input: stdin, output: stdout });

/**
 * Gets a value: the option when given, else the answer to a question (Enter accepts the default),
 * else the default. Asks again while the validator returns an error message.
 */
const ask = async (
    question: string,
    option: string | undefined,
    defaultValue: string,
    validate?: (value: string) => string | null
): Promise<string> => {
    if (option !== undefined || !prompt) {
        const value = option ?? defaultValue;
        const error = validate?.(value);
        if (error) {
            throw new Error(`${question}: ${error}`);
        }
        return value;
    }
    for (;;) {
        const answer = (await prompt.question(`${question}${defaultValue ? ` [${defaultValue}]` : ""}: `)).trim();
        const value = answer.length > 0 ? answer : defaultValue;
        const error = validate?.(value);
        if (!error) {
            return value;
        }
        console.log(`  ${error}`);
    }
};

const required = (value: string) => (value.trim().length > 0 ? null : "A value is required.");

const isColor = (value: string) => (colorPattern.test(value) ? null : "Use a #rrggbb color.");

const isUrl = (value: string) => {
    if (value === "") {
        return null;
    }
    try {
        new URL(value);
        return null;
    } catch {
        return "Not a valid URL.";
    }
};

const isIcon = (value: string) => {
    if (value === "") {
        return null;
    }
    if (![".svg", ".png"].includes(extname(value).toLowerCase())) {
        return "The icon must be an .svg or .png file.";
    }
    return existsSync(resolve(value)) ? null : `File not found: ${resolve(value)}`;
};

/** Replaces the generated README with one for the new application. */
const createReadme = (config: AppConfig, repository: Repository | null) => `# ${config.name}

${config.description}

${config.appUrl ? `**Use it online:** ${config.appUrl} — open it in a browser, or install it as an app from the browser's address bar or menu (*Install app* / *Add to Home Screen*). It works offline after the first visit.\n\n` : ""}Built with React, Vite, Ant Design, i18next, styled-components, Font Awesome and \`vite-plugin-pwa\`.

## Development
\`\`\`bash
npm install
npm run dev
\`\`\`

- \`npm run build\`: type-check and build into \`dist\`
- \`npm test\`: run the unit and component tests (Vitest); \`npm run test:watch\` to watch
- \`npm run lint\`: run Biome lint, format and check; \`npm run lint-fix\` to fix
- \`npm run generate-pwa-assets\`: regenerate the PWA icons from \`${config.icon}\`

The application name, description, colors, copyright and URLs are in \`app.config.json\`.

Every push to \`develop\` is built and published to GitHub Pages by \`.github/workflows/deploy-pages.yml\`${repository ? ` once GitHub Pages is on (*GitHub Actions* source in the [repository settings](https://github.com/${repository.owner}/${repository.name}/settings/pages)); until then the workflow is skipped` : ""}.
A merge that changes the version in \`package.json\` creates a \`vX.Y.Z\` tag and a GitHub release (\`.github/workflows/release.yml\`).
${config.iconCredit ? `\n## Credits\nApp icon: [${config.iconCredit.source}](${config.iconCredit.url}) by ${config.iconCredit.author}.\n` : ""}
## License
[MIT](LICENSE) © ${config.copyrightYears} ${config.copyrightHolder}
`;

/** Copies the icon into public/ and regenerates the PWA icons when the dependencies are installed. */
const applyIcon = (config: AppConfig, iconPath: string) => {
    if (iconPath !== "") {
        const extension = extname(iconPath).toLowerCase();
        const target = `public/app-icon${extension}`;
        if (resolve(iconPath) !== join(root, target)) {
            copyFileSync(resolve(iconPath), join(root, target));
        }
        // Remove an icon source with the other extension (the template's placeholder SVG, for instance).
        for (const other of [".svg", ".png"].filter(e => e !== extension)) {
            rmSync(join(root, `public/app-icon${other}`), { force: true });
        }
        config.icon = target;
    }

    const generator = join(root, "node_modules", "@vite-pwa", "assets-generator", "bin", "pwa-assets-generator.mjs");
    if (existsSync(generator)) {
        console.log("Generating the PWA icons…");
        const result = spawnSync(process.execPath, [generator, "--config", "./pwa-assets.config.ts"], {
            cwd: root,
            stdio: "inherit",
        });
        if (result.status !== 0) {
            console.warn("Generating the icons failed; run `npm run generate-pwa-assets` after fixing the problem.");
        }
    } else {
        console.log("Run `npm install` and then `npm run generate-pwa-assets` to generate the PWA icons.");
    }
};

/** Applies the merge settings, the default branch and the branch ruleset to the GitHub repository. */
const setupGitHub = (repository: Repository) => {
    const slug = `${repository.owner}/${repository.name}`;
    if (run("gh", ["--version"]) === null) {
        throw new Error("The GitHub CLI (gh) is needed for --setup-github: https://cli.github.com");
    }

    console.log(`Applying the repository settings to ${slug}…`);
    const settings = run("gh", [
        "api",
        "--method",
        "PATCH",
        `repos/${slug}`,
        "-F",
        "allow_rebase_merge=true",
        "-F",
        "allow_squash_merge=false",
        "-F",
        "allow_merge_commit=false",
        "-F",
        "delete_branch_on_merge=true",
        "-f",
        "default_branch=develop",
    ]);
    if (settings === null) {
        throw new Error(`Could not update ${slug}. Is the "develop" branch pushed, and do you have admin rights?`);
    }

    // The ruleset lets the repository administrators bypass it (for a user's repository, the user itself).
    const ruleset = readJson<{ name: string; bypass_actors?: unknown[] }>(".github/rulesets/develop.json");
    const ownerType = run("gh", ["api", `users/${repository.owner}`, "--jq", ".type"]);
    const userId = ownerType === "User" ? run("gh", ["api", "user", "--jq", ".id"]) : null;
    ruleset.bypass_actors = userId
        ? [{ actor_id: Number(userId), actor_type: "User", bypass_mode: "always" }]
        : [{ actor_id: 5, actor_type: "RepositoryRole", bypass_mode: "always" }];

    const existing = run("gh", [
        "api",
        `repos/${slug}/rulesets`,
        "--jq",
        `.[] | select(.name == "${ruleset.name}") | .id`,
    ]);
    const path = existing ? `repos/${slug}/rulesets/${existing.split(/\s+/)[0]}` : `repos/${slug}/rulesets`;
    const result = run(
        "gh",
        ["api", "--method", existing ? "PUT" : "POST", path, "--input", "-"],
        JSON.stringify(ruleset)
    );
    if (result === null) {
        throw new Error(`Could not apply the "${ruleset.name}" ruleset to ${slug}.`);
    }
    console.log(`${existing ? "Updated" : "Created"} the "${ruleset.name}" ruleset.`);

    setupPages(slug);
};

/** Turns on GitHub Pages with GitHub Actions as the source, for the deploy-pages workflow. */
const setupPages = (slug: string) => {
    const buildType = run("gh", ["api", `repos/${slug}/pages`, "--jq", ".build_type"]);
    if (buildType === "workflow") {
        console.log("GitHub Pages already deploys from GitHub Actions.");
        return;
    }
    // POST creates the Pages site; PUT switches an existing one (deploying from a branch) to GitHub Actions.
    const method = buildType === null ? "POST" : "PUT";
    const result = run("gh", ["api", "--method", method, `repos/${slug}/pages`, "-f", "build_type=workflow"]);
    if (result === null) {
        // Not fatal: Pages may be unavailable, e.g. for a private repository on the free plan.
        console.warn(
            "Could not turn on GitHub Pages; turn it on in Settings > Pages (Source: GitHub Actions) to deploy the app."
        );
        return;
    }
    console.log(
        `Turned on GitHub Pages. The next push to develop deploys the app (or run "Deploy to GitHub Pages" by hand).`
    );
};

const main = async () => {
    if (options.help) {
        console.log(help);
        return;
    }

    const config = readJson<AppConfig>("app.config.json");
    const packageJson = readJson<{
        name: string;
        description: string;
        version: string;
        scripts: Record<string, string>;
    }>("package.json");
    const isTemplate = packageJson.name === templateRepositoryName;

    console.log("Initializing the project. Press Enter to accept a default.\n");

    // The repository decides the defaults of most other values.
    const remote = getRemoteRepository();
    const repositoryText = await ask(
        "GitHub repository (owner/name, empty for none)",
        options.repository,
        remote ? `${remote.owner}/${remote.name}` : "",
        value => (value === "" || parseRepository(value) ? null : "Use the form owner/name.")
    );
    const repository = repositoryText ? parseRepository(repositoryText) : null;
    const folderName = repository?.name ?? basename(root);

    const name = await ask(
        "Application name",
        options.name,
        isTemplate || config.name === "PWA Template" ? toTitle(folderName) : config.name,
        required
    );
    const shortName = await ask(
        "Short name (home screen)",
        options["short-name"],
        isTemplate ? name : config.shortName,
        required
    );
    const description = await ask("Description", options.description, config.description, required);
    const packageName = await ask(
        "npm package name",
        options["package-name"],
        isTemplate ? toPackageName(folderName) : packageJson.name,
        value => (packageNamePattern.test(value) ? null : "Use lowercase letters, digits, '-', '.' and '_'.")
    );
    const holder = await ask(
        "Copyright holder",
        options.holder,
        isTemplate && repository ? repository.owner : config.copyrightHolder,
        required
    );
    const years = await ask(
        "Copyright years",
        options.years,
        isTemplate ? String(new Date().getFullYear()) : config.copyrightYears,
        required
    );
    const authorUrl = await ask(
        "Author URL",
        options["author-url"],
        repository ? `https://github.com/${repository.owner}` : config.authorUrl,
        isUrl
    );
    const appUrl = await ask(
        "App URL",
        options["app-url"],
        repository ? `https://${repository.owner.toLowerCase()}.github.io/${repository.name}/` : config.appUrl,
        isUrl
    );
    const iconPath = await ask("Icon (a square .svg or .png, empty to keep the current)", options.icon, "", isIcon);
    const iconAuthor = await ask(
        "Icon author, if someone else made it (empty for none)",
        options["icon-author"],
        iconPath === "" ? (config.iconCredit?.author ?? "") : ""
    );
    const iconSource = iconAuthor
        ? await ask(
              "Icon source site",
              options["icon-source"],
              iconPath === "" ? (config.iconCredit?.source ?? "") : "",
              required
          )
        : "";
    const iconUrl = iconAuthor
        ? await ask(
              "Icon URL",
              options["icon-url"],
              iconPath === "" ? (config.iconCredit?.url ?? "") : "",
              value => required(value) ?? isUrl(value)
          )
        : "";
    const themeColor = await ask("Theme color", options["theme-color"], config.themeColor, isColor);
    const backgroundColor = await ask("Background color", options["background-color"], config.backgroundColor, isColor);
    prompt?.close();

    const updated: AppConfig = {
        ...config,
        name,
        shortName,
        description,
        themeColor,
        backgroundColor,
        copyrightHolder: holder,
        copyrightYears: years,
        authorUrl,
        repositoryUrl: repository ? `https://github.com/${repository.owner}/${repository.name}` : "",
        appUrl,
        iconCredit: iconAuthor ? { author: iconAuthor, source: iconSource, url: iconUrl } : null,
    };

    applyIcon(updated, iconPath);
    writeJson("app.config.json", updated);

    packageJson.name = packageName;
    packageJson.description = description;
    if (isTemplate) {
        packageJson.version = "0.1.0";
    }
    if (!options["keep-script"]) {
        delete packageJson.scripts.initialize;
    }
    writeJson("package.json", packageJson);

    writeText("LICENSE", readText("LICENSE").replace(/^Copyright \(c\) .*$/m, `Copyright (c) ${years} ${holder}`));

    if (isTemplate) {
        writeText("README.md", createReadme(updated, repository));
        writeText("AGENTS.md", readText("AGENTS.md").replace(/\n## Template initialization\n[\s\S]*?(?=\n## |$)/, ""));
    }

    if (existsSync(join(root, "package-lock.json"))) {
        // Keep the lock file's package name in step with package.json.
        const lock = readJson<{ name?: string; packages?: Record<string, { name?: string }> }>("package-lock.json");
        lock.name = packageName;
        if (lock.packages?.[""]) {
            lock.packages[""].name = packageName;
        }
        writeText("package-lock.json", `${JSON.stringify(lock, null, 2)}\n`);
    }

    console.log(`\nInitialized "${name}" (${packageName}).`);

    if (options["setup-github"]) {
        if (!repository) {
            throw new Error("--setup-github needs a GitHub repository (--repository owner/name).");
        }
        setupGitHub(repository);
    }

    if (!options["keep-script"]) {
        const script = fileURLToPath(import.meta.url);
        rmSync(script);
        if (readdirSync(dirname(script)).length === 0) {
            rmSync(dirname(script), { recursive: true });
        }
        console.log("Removed the initialization script (use --keep-script to keep it).");
    }

    console.log("\nNext: review the changes (git diff), run `npm run lint-fix`, `npm test`, and commit.");
};

main().catch((error: unknown) => {
    prompt?.close();
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
