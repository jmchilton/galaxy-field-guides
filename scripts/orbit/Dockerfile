# Orbit in a box. `pnpm orbit setup` builds it. Orbit runs commands that a language model writes, so it gets this
# container and the folder of one run, and never the rest of the machine.
FROM node:24-bookworm-slim
ARG ORBIT_VERSION
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl git jq python3 python3-openpyxl python3-requests \
  && rm -rf /var/lib/apt/lists/* \
  && npm install --global --no-fund --no-audit "@galaxyproject/orbit@${ORBIT_VERSION}" \
  && npm cache clean --force
# Docker would make these for root when it mounts the folders inside them. The user may have any number
RUN mkdir -p /home/node/.pi/agent /home/node/.orbit && chmod -R 777 /home/node
USER node
WORKDIR /work
ENTRYPOINT ["orbit"]
