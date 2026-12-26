FROM node:lts AS setup
RUN npm install --global corepack && corepack enable
WORKDIR /usr/dev
COPY . .
RUN yarn install

FROM setup AS analyze
RUN yarn lint

FROM setup AS check
RUN yarn check

FROM setup AS test
RUN yarn test

FROM setup AS build
RUN yarn build

FROM build AS release
USER root 
RUN git config --global credential.helper store && \
    git config --global user.name "Circle CI" && \
    git config --global user.email "circle-ci@zthunworks.com"
RUN --mount=type=secret,id=GIT_CREDENTIALS,dst=/root/.git-credentials,required=true \
    --mount=type=secret,id=NPM_ID_TOKEN,env=NPM_ID_TOKEN,required=true \
    --mount=type=secret,id=GH_TOKEN,env=GH_TOKEN,required=true \
    CIRCLECI=true yarn release

FROM node:lts-alpine AS janitor-cli
ARG VERSION
RUN npm install -g @zthun/janitor-cli@${VERSION:-latest}
CMD ["janitor"]