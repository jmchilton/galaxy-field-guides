"""Apply the supplied-account policy only inside an Orbit checker process."""

import json
import os
import runpy
import stat
import sys
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urlsplit
from urllib.request import BaseHandler, HTTPRedirectHandler, ProxyHandler, build_opener, install_opener


def origin(url):
    parsed = urlsplit(url)
    ports = {"http": 80, "https": 443}
    if (parsed.scheme not in ports or parsed.hostname not in ("127.0.0.1", "::1")
            or parsed.username is not None or parsed.password is not None):
        raise URLError("The Orbit checker requires a trusted loopback destination")
    return parsed.scheme, parsed.hostname, parsed.port if parsed.port is not None else ports[parsed.scheme]


def verify_file(fd, binding):
    found = os.fstat(fd)
    identity = {"device": str(found.st_dev), "inode": str(found.st_ino), "changedNs": str(found.st_ctime_ns)}
    if (not stat.S_ISREG(found.st_mode) or found.st_uid != os.getuid() or found.st_mode & 0o077
            or any(binding.get(key) != value for key, value in identity.items())):
        raise URLError("The private Orbit account file changed before live grading")


class BoundRequests(BaseHandler):
    def __init__(self, binding, fd):
        self.binding, self.fd = binding, fd
        self.allowed = origin(binding["origin"])

    def http_request(self, request):
        verify_file(self.fd, self.binding)
        if origin(request.full_url) != self.allowed:
            raise URLError("The Orbit checker request left the selected Galaxy origin")
        return request

    https_request = file_request = ftp_request = data_request = http_request


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def loopback_opener(binding, fd):
    verify_file(fd, binding)
    return build_opener(ProxyHandler({}), BoundRequests(binding, fd), NoRedirect())


def main():
    # FD 3 holds the caller's original file, opened and checked by the runner.
    binding, script, *args = sys.argv[1:]
    install_opener(loopback_opener(json.loads(binding), 3))
    sys.argv = [script, *args]
    sys.path.insert(0, str(Path(script).resolve().parent))
    runpy.run_path(script, run_name="__main__")


if __name__ == "__main__":
    main()
