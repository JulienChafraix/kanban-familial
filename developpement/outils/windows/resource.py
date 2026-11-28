"""Shim local Windows : resource n'existe pas sous Windows. Tests locaux seulement."""

RLIMIT_NOFILE = 7
RLIM_INFINITY = -1


def getrlimit(res):
    return (8192, 8192)


def setrlimit(res, limits):
    return None
