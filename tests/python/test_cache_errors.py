import json
import pytest
from codegraph.graph.builder import load_graph

@pytest.mark.parametrize('payload', ['broken', '[]', '{"nodes":{},"edges":[]}'])
def test_corrupt_graph_is_distinguishable_from_missing_graph(tmp_path, payload):
    cache = tmp_path / 'codegraph-cache'
    cache.mkdir()
    (cache / 'graph.json').write_text(payload, encoding='utf-8')
    with pytest.raises(ValueError, match='GRAPH_CACHE_CORRUPT'):
        load_graph(str(tmp_path))

def test_missing_graph_is_still_none(tmp_path):
    assert load_graph(str(tmp_path)) is None

def test_valid_graph_loads(tmp_path):
    cache = tmp_path / 'codegraph-cache'
    cache.mkdir()
    graph = {'nodes': [], 'edges': []}
    (cache / 'graph.json').write_text(json.dumps(graph), encoding='utf-8')
    assert load_graph(str(tmp_path)) == graph
