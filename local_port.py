"""Discover a running local Academy or select an available loopback port."""
import http.client
import socket


def ready(port):
    conn = http.client.HTTPConnection("127.0.0.1",port,timeout=.45)
    try:
        conn.request("GET","/api/summit-ready")
        r=conn.getresponse()
        return r.status==200 and r.read(64)==b"summit-academy-v1"
    except (OSError,http.client.HTTPException):
        return False
    finally:
        conn.close()


def available(port,host='127.0.0.1'):
    try:
        with socket.socket() as sock:
            sock.bind((host,port))
            return True
    except OSError:
        return False


def choose():
    candidates=(8390,18390,24190,32890,43190)
    free=None
    for port in candidates:
        if available(port):
            free=free or port
        elif ready(port):
            return port
    if free:return free
    raise RuntimeError("No available Summit loopback port")


def service_url():
    port=choose()
    if not ready(port):
        raise RuntimeError("Start Summit before running the benchmark")
    return f"http://127.0.0.1:{port}"


def pairing_port(host):
    for port in (8391,18391,24191,32891,43191):
        if available(port,host):
            return port
    raise RuntimeError("No available Summit pairing port")
