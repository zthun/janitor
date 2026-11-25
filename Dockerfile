FROM node:lts AS setup
RUN npm install --global corepack && corepack enable
WORKDIR /usr/dev
COPY . .
RUN yarn install

FROM setup AS build
RUN yarn build

FROM build AS check
RUN yarn check

FROM build AS analyze
RUN yarn lint

FROM build AS test
RUN yarn test

FROM build AS release
USER root
RUN git config --global credential.helper store && \
    git config --global user.name "Circle CI" && \
    git config --global user.email "circle-ci@zthunworks.com" && \
    git remote set-url origin https://github.com/zthun/janitor
RUN --mount=type=secret,id=GIT_CREDENTIALS,dst=/root/.git-credentials,required=true npx lerna version --conventional-commits --yes --no-push -m "build: version [skip ci]" && \
    yarn install && \
    git add . && \
    git commit --allow-empty -m "build: update yarn lockfile [skip ci]" && \
    git push && \
    git push --tags
CMD ["./node_modules/.bin/lerna", "publish", "from-package", "--yes"]
