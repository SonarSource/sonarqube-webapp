# SonarQube Webapp

[![Build SQ-Community Build Webapp](https://github.com/SonarSource/sonarqube-webapp/actions/workflows/build-sq-cb.yml/badge.svg)](https://github.com/SonarSource/sonarqube-webapp/actions/workflows/build-sq-cb.yml)
[![Quality Gate Status](https://next.sonarqube.com/sonarqube/api/project_badges/measure?project=sonarqube-webapp&metric=alert_status&token=sqb_91e4c80f079956fc15a3eca994eb32da0de9ed32)](https://next.sonarqube.com/sonarqube/dashboard?id=sonarqube-webapp)

This repository contains the source code of the UI of SonarQube. The server code is hosted in the [sonarqube repository](https://github.com/SonarSource/sonarqube).

## Continuous Inspection

SonarQube provides the capability to not only show the health of an application but also to highlight issues newly introduced. With a Quality Gate in place, you can [achieve Clean Code](https://www.sonarsource.com/solutions/clean-code/) and therefore improve code quality systematically.

## Links

- [Website](https://www.sonarsource.com/products/sonarqube)
- [Download](https://www.sonarsource.com/products/sonarqube/downloads)
- [Documentation](https://docs.sonarsource.com/sonarqube)
- [SonarQube backend source code](https://github.com/SonarSource/sonarqube)
- [X](https://twitter.com/SonarQube)
- [SonarSource](https://www.sonarsource.com), author of SonarQube
- [Issue tracking](https://jira.sonarsource.com/browse/SONAR/), read-only. Only SonarSourcers can create tickets.
- [Responsible Vulnerability Disclosure](https://community.sonarsource.com/t/responsible-vulnerability-disclosure/9317)
- [Next](https://next.sonarqube.com/sonarqube) instance of the next SonarQube version

## Have Questions or Feedback?

For support questions ("How do I?", "I got this error, why?", ...), please first read the [documentation](https://docs.sonarsource.com/sonarqube) and then head to the [Sonar Community](https://community.sonarsource.com/c/help/sq) forum. The answer to your question has likely already been answered! 🤓

Be aware that this forum is a community, so the standard pleasantries ("Hi", "Thanks", ...) are expected. And if you don't get an answer to your thread, you should sit on your hands for at least three days before bumping it. Operators are not standing by. 😄

## Contributing

If you would like to see a new feature or report a bug, please create a new thread on our [forum](https://community.sonarsource.com/c/sq/10).

Please be aware that we are not actively looking for feature contributions. The truth is that it's extremely difficult for someone outside SonarSource to comply with our roadmap and expectations. Therefore, we typically only accept minor cosmetic changes and typo fixes.

With that in mind, if you would like to submit a code contribution, please create a pull request for this repository. Please explain your motives to contribute this change: what problem you are trying to fix, what improvement you are trying to make.

Make sure that you follow our [code style](https://github.com/SonarSource/sonar-developer-toolset#code-style) and all tests are passing.

When adding a feature or changing user-visible behavior, check whether existing
E2E scenarios need updating. Consider new E2E coverage for crucial core happy
paths that depend on UI/backend integration; cover other paths with unit or
frontend integration tests. Explain your coverage decision and what you validated
in the pull request.

Willing to contribute to SonarSource products? We are looking for smart, passionate, and skilled people to help us build world-class code-quality solutions. Have a look at our current [job offers here](https://www.sonarsource.com/company/jobs/)!

## Building

First, note that this repository only contains the UI of SonarQube, you can find the server code in the [sonarqube repository](https://github.com/SonarSource/sonarqube).

To locally build the UI from sources, follow these instructions.

### Build

Execute from the project base directory:

```bash
cd apps/sq-server

# install dependencies, only needed the first time
yarn

# build the webapp
yarn build

```

The distribution files are generated in the `apps/sq-server/build/webapp' directory.

### Regenerate OpenAPI clients

Run `yarn generate-api` from the root of the full checkout. See the
[OpenAPI generation skill](.agents/skills/generate-openapi-clients/SKILL.md) for details.

### Run the UI locally for development

```bash
# Start the dev server targeting a SonarQube instance located at http://localhost:9000
yarn start-sqs

# Start the dev server targeting a SonarQube instance located at http://my-sonarqube.org
PROXY=http://my-sonarqube.org yarn start-sqs
```

#### Serve the dev server over HTTPS (optional)

When `PROXY` is an `https://` URL, the dev server can be served over HTTPS too. This needs
[mkcert](https://github.com/FiloSottile/mkcert) to be installed. The first `yarn start-sqc` or `yarn start-sqs` then creates a
trusted certificate (it may ask for your password) and uses it. Without mkcert, a warning is shown and the dev server starts
over HTTP as usual.

```bash
# macOS
brew install mkcert

# Linux (see https://github.com/FiloSottile/mkcert#linux for other distributions)
sudo apt install libnss3-tools && brew install mkcert

# Windows
choco install mkcert

# Start the dev server over HTTPS
PROXY=https://sonarcloud.io yarn start-sqc

# Force HTTP
HTTPS=false PROXY=https://sonarcloud.io yarn start-sqc
```

The certificate is stored in `~/.sonarqube-webapp/certs` and renewed automatically. Use `HTTPS_KEY` and `HTTPS_CERT` to provide your own.
If the setup fails (for example when your machine does not allow trusting a certificate), the dev server starts over HTTP and does not ask again, until you run `yarn setup-https` to retry.

### Validate your changes and test

```bash
yarn validate

```

For fast lint feedback on specific files, including warning-level issues, run the
cacheable `lint-files` target from the repository root. Paths are relative to the
owning project root:

```bash
yarn nx run sq-server:lint-files -- "src/path/to/file.ts" "src/path/to/another-file.tsx"
```

Run once per project when files span multiple projects. Warnings cause the command
to fail. Omit the file arguments to check unstaged tracked files and untracked files
supported by Oxlint within that project (staged-only changes are excluded):

```bash
yarn nx run sq-server:lint-files
```

If no matching files exist, the target exits without scanning anything.

The target supports `--fix` and `--format` (`-f`). `--fix-dry-run` is rejected because
Oxlint cannot report fixes without applying them.
Options without file arguments use the same automatic file
selection. Ignored files do not produce warnings; actual lint warnings still fail.
Other options are rejected to avoid mistaking option values for file paths.

### Building the whole SonarQube with a custom UI

If you want to build the whole SonarQube with a custom UI, you must also clone the `sonarqube` repository, which contains the backend code.

You can then do the following:

```bash
cd /path/to/sonarqube-webapp/apps/sq-server
# do your changes to have a custom UI

# build the webapp
yarn build

# Move in the sonarqube repository to build it
cd /path/to/sonarqube

# build the sonarqube repository using the custom build of the webapp
WEBAPP_BUILD_PATH=/path/to/sonarqube-webapp/apps/sq-server/build/webapp ./gradlew build
```

You can then start the SonarQube server as usual using the `start.sh` script from the `sonarqube` repository.

## Translations files

Default English translations live in feature catalogs:

- Server: `libs/sq-server-commons/src/l10n/default/*.json`, merged by `l10n/default.ts`.
- Cloud: `private/apps/sq-cloud/src/l10n/messages/*.json`, merged by `l10n/messages.ts`.

Keep messages used with the same wording by both products in `libs/shared/src/l10n/messages/`
(public) or `private/libs/shared/src/l10n/messages/` (private). Leave product-specific messages
in the relevant product catalog. A product catalog can override a shared message when its wording
needs to differ.
See [translation catalog details](config/vite/README.md).

The format of the file is no longer a `.properties` file but you can still generate a file of this format by running the following command:

```bash
cd apps/sq-server

# generate a backward compatible .properties file with all the translation keys
yarn generate-translation-keys
```

Note that contributing extensions for translations into other languages still work the same way as before. It's just the source of truth for the default translations that moved here.

## License

Copyright 2008-2025 SonarSource.

Licensed under the [GNU Lesser General Public License, Version 3.0](https://www.gnu.org/licenses/lgpl.txt)
