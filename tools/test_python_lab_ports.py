"""Network isolation checks for the disposable browser-lab port preflight."""
import os
import socket
import sys
import unittest
from run_python_browser_gate import assert_ports_available


class LabPortTests(unittest.TestCase):
    def test_active_listener_is_never_reused(self):
        with socket.socket() as listener:
            if os.name=='posix':listener.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
            listener.bind(('127.0.0.1',0));listener.listen()
            with self.assertRaises(OSError):assert_ports_available((listener.getsockname()[1],))

    def test_available_ephemeral_port_is_accepted(self):
        assert_ports_available((0,))

    @unittest.skipUnless(sys.platform.startswith('linux'),'Linux TIME_WAIT semantics')
    def test_linux_time_wait_is_not_an_active_server(self):
        with socket.socket() as listener:
            listener.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
            listener.bind(('127.0.0.1',0));listener.listen()
            port=listener.getsockname()[1]
            with socket.create_connection(('127.0.0.1',port),timeout=2) as client:
                connection,_=listener.accept()
                with connection:
                    connection.shutdown(socket.SHUT_WR)
                    self.assertEqual(client.recv(1),b'')
        # The accepted server connection initiated FIN and remains in TIME_WAIT.
        with socket.socket() as plain:
            with self.assertRaises(OSError):plain.bind(('127.0.0.1',port))
        assert_ports_available((port,))


if __name__=='__main__':unittest.main()
