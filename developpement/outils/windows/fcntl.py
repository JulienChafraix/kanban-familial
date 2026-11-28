"""Shim local Windows : fcntl n'existe pas sous Windows. Tests locaux seulement."""

LOCK_SH, LOCK_EX, LOCK_NB, LOCK_UN = 1, 2, 4, 8
F_GETFL, F_SETFL, F_GETFD, F_SETFD = 3, 4, 1, 2


def flock(fd, op):
    return None


def lockf(fd, cmd, *a):
    return None


def fcntl(fd, cmd, arg=0):
    return 0


def ioctl(fd, req, arg=0, mutate=True):
    return 0
