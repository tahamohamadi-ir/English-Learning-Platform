import local_port
from test_server import client


def test_discovery_ignores_reserved_port(monkeypatch):
    monkeypatch.setattr(local_port,"available",lambda p:p!=8390)
    monkeypatch.setattr(local_port,"ready",lambda p:False)
    assert local_port.choose()==18390


def test_discovery_reuses_instance(monkeypatch):
    monkeypatch.setattr(local_port,"available",lambda p:p!=24190)
    monkeypatch.setattr(local_port,"ready",lambda p:p==24190)
    assert local_port.service_url()=="http://127.0.0.1:24190"


def test_readiness_route(client):
    assert client.get("/api/summit-ready").text=="summit-academy-v1"
    assert client.get("/api/summit-ready",headers={"Origin":"http://example.org"}).status_code==403


def test_pairing_port(monkeypatch):
    monkeypatch.setattr(local_port,"available",lambda p,host:p!=8391 and host=="192.168.1.8")
    assert local_port.pairing_port("192.168.1.8")==18391
