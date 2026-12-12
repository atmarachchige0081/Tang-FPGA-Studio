FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
    binutils dbus-x11 libc-bin xauth xdotool xvfb \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 smoke

# Deliberately do not install WebKitGTK or JavaScriptCoreGTK. The packaged
# application must bring both and their child processes to this offline host.
WORKDIR /smoke
USER smoke
