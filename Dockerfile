FROM node:lts AS setup
RUN npm install --global corepack && corepack enable
WORKDIR /usr/dev
COPY . .
RUN yarn install

FROM setup AS check
RUN yarn check

FROM setup AS analyze
RUN yarn lint

FROM setup AS test
RUN yarn test

FROM setup AS build
RUN yarn build

FROM build AS release
USER root 
RUN --mount=type=secret,id=GIT_CREDENTIALS,dst=/root/.git-credentials,required=true \
    --mount=type=secret,id=NPM_ID_TOKEN,env=NPM_ID_TOKEN,required=true \
    git config --global credential.helper store && \
    git config --global user.name "Circle CI" && \
    git config --global user.email "circle-ci@zthunworks.com" && \
    CIRCLECI=true npx lerna publish --yes --conventional-commits --loglevel debug --concurrency 1