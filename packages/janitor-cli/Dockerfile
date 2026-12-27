FROM node:lts-alpine
ARG VERSION
RUN npm install -g @zthun/janitor-cli@${VERSION:-latest}
CMD ["janitor"]