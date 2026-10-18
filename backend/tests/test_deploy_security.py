"""Exercise the restricted deployment contract with isolated fake commands."""

import json
import os
import subprocess
import sys
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[2] / "deploy" / "github-actions-deploy.sh"
TOKEN = "test-only-short-lived-token"
TARGET = "b" * 40


def run_deploy(tmp_path: Path, command: str, *, bad_origin: bool = False):
    project = tmp_path / "project"
    project.mkdir()
    cache = tmp_path / "cache"
    cache.mkdir()
    script = tmp_path / "deploy.sh"
    script.write_text(
        SOURCE.read_text()
        .replace("/opt/freelingo", str(project))
        .replace("/home/rey/.cache", str(cache))
    )
    fakebin = tmp_path / "bin"
    fakebin.mkdir()
    fake = fakebin / "fake"
    fake.write_text(f"#!{sys.executable}\n" + r"""
import json, os, subprocess, sys
name = os.path.basename(sys.argv[0])
args = sys.argv[1:]
assert os.environ['TEST_TOKEN'] not in ' '.join(args)
if name == 'git':
    original = list(args)
    while args[:1] == ['-c']:
        args = args[2:]
    if args == ['branch', '--show-current']:
        print('main')
    elif args == ['remote', 'get-url', 'origin']:
        print('bad-origin' if os.environ.get('BAD_ORIGIN') else 'git@github.com:rey666rey/freelingo.git')
    elif args == ['rev-parse', 'HEAD']:
        print('a' * 40)
    elif args[:1] == ['fetch']:
        assert 'credential.helper=' in original
        assert 'url.https://github.com/.insteadOf=git@github.com:' in original
        askpass = os.environ['GIT_ASKPASS']
        assert subprocess.check_output([askpass, 'Username'], text=True).strip() == 'x-access-token'
        assert subprocess.check_output([askpass, 'Password'], text=True).strip() == os.environ['TEST_TOKEN']
        assert os.environ['GIT_TERMINAL_PROMPT'] == '0'
    elif args[:1] == ['status']:
        pass
    elif args[:1] not in (['cat-file'], ['merge-base'], ['merge']):
        raise AssertionError(args)
elif name == 'docker':
    if args[:1] == ['login']:
        assert sys.stdin.read().strip() == os.environ['TEST_TOKEN']
        assert 'FREELINGO_DEPLOY_TOKEN' not in os.environ
elif name not in ('curl', 'flock', 'sleep'):
    raise AssertionError(name)
with open(os.environ['TEST_LOG'], 'a') as f:
    f.write(json.dumps({'command': name, 'arguments': args}) + '\n')
""")
    fake.chmod(0o755)
    for name in ["git", "docker", "curl", "flock", "sleep"]:
        (fakebin / name).symlink_to(fake)
    log = tmp_path / "commands.jsonl"
    env = {
        **os.environ,
        "PATH": str(fakebin) + os.pathsep + os.environ["PATH"],
        "SSH_ORIGINAL_COMMAND": command,
        "TEST_TOKEN": TOKEN,
        "TEST_LOG": str(log),
    }
    if bad_origin:
        env["BAD_ORIGIN"] = "1"
    result = subprocess.run(
        ["bash", str(script)], input=TOKEN + "\n", text=True, capture_output=True, env=env
    )
    events = [json.loads(x) for x in log.read_text().splitlines()] if log.exists() else []
    return result, events, cache


def test_deploy_uses_ephemeral_https_auth_and_cleans_up(tmp_path):
    result, events, cache = run_deploy(tmp_path, f"deploy {TARGET} rey666rey")
    assert result.returncode == 0, result.stderr
    assert TOKEN not in result.stdout + result.stderr
    assert not list(cache.glob("freelingo-ghcr.*"))
    assert any(x["command"] == "docker" and x["arguments"][0] == "login" for x in events)
    assert any(x["command"] == "git" and x["arguments"][0] == "fetch" for x in events)


def test_deploy_rejects_arbitrary_ssh_commands(tmp_path):
    result, events, _ = run_deploy(tmp_path, "sh -c unwanted-command")
    assert result.returncode != 0
    assert not events


def test_deploy_rejects_unexpected_repository_and_cleans_up(tmp_path):
    result, events, cache = run_deploy(tmp_path, f"deploy {TARGET} rey666rey", bad_origin=True)
    assert result.returncode != 0
    assert not any(x["command"] == "docker" for x in events)
    assert not list(cache.glob("freelingo-ghcr.*"))
