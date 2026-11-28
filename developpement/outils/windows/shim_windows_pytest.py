"""Plugin pytest pour Windows, chargé à la demande (``-p shim_windows_pytest``).

La boucle asyncio Proactor de Windows crée une paire de sockets AF_INET que
pytest-socket (activé par le plugin HA) interdit. On neutralise donc le
blocage des sockets. Sous Linux (CI), ce plugin n'est pas utilisé et le
blocage reste actif.
"""

import pytest_socket

pytest_socket.disable_socket = lambda *a, **k: None
pytest_socket.socket_allow_hosts = lambda *a, **k: None
