"""Offline, reproducible Context Subgraph benchmark.

Example: python scripts/benchmark_context.py --budget 160 --report benchmark.md
"""
from __future__ import annotations
import argparse, json, statistics, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from codegraph.graph.query import context_subgraph
from codegraph.tokenizer import count_tokens

GRAPH={"nodes":[
 {"id":"api","name":"login","type":"function","file":"src/api.py","rank":.9},
 {"id":"auth","name":"AuthService","type":"class","file":"src/auth.py","rank":.85},
 {"id":"token","name":"TokenStore","type":"class","file":"src/token.py","rank":.7},
 {"id":"db","name":"Database","type":"class","file":"src/db.py","rank":.6},
 {"id":"audit","name":"AuditLogger","type":"class","file":"src/audit.py","rank":.2},
 {"id":"config","name":"Config","type":"module","file":"src/config.py","rank":.1}],
 "edges":[{"from":"api","to":"auth","relation":"calls"},{"from":"auth","to":"token","relation":"calls"},{"from":"token","to":"db","relation":"imports"},{"from":"auth","to":"audit","relation":"calls"},{"from":"auth","to":"config","relation":"relates-to"}]}
DEFAULT_DATASET={"metadata":{"name":"built-in-fixture","kind":"synthetic"},"cases":[
 {"id":"auth-dependencies","question":"AuthService","required_nodes":["auth","token","db"],"expected_paths":[["auth","token","db"]]},
 {"id":"database-callers","question":"what calls Database","required_nodes":["token"],"expected_paths":[]},
 {"id":"login-context","question":"login","required_nodes":["api","auth"],"expected_paths":[["api","auth"]]}]}
VARIANTS={"keyword":{"use_graph_expansion":False,"use_pagerank":False,"use_graph_distance":False},"semantic":{"use_graph_expansion":False,"use_pagerank":True,"use_graph_distance":False},"full":{"use_graph_expansion":True,"use_pagerank":True,"use_graph_distance":True},"no_pagerank":{"use_graph_expansion":True,"use_pagerank":False,"use_graph_distance":True},"no_distance":{"use_graph_expansion":True,"use_pagerank":True,"use_graph_distance":False}}

def load_dataset(source: str|Path|dict)->dict:
    data=json.loads(Path(source).read_text(encoding="utf-8")) if isinstance(source,(str,Path)) else source
    if not isinstance(data,dict) or not isinstance(data.get("cases"),list) or not data["cases"]: raise ValueError("dataset must contain a non-empty cases array")
    ids=set()
    for case in data["cases"]:
        if not isinstance(case,dict) or not case.get("id") or not case.get("question") or not case.get("required_nodes"): raise ValueError("every case needs id, question and required_nodes")
        if case["id"] in ids: raise ValueError(f"duplicate case id: {case['id']}")
        ids.add(case["id"])
        if not isinstance(case["required_nodes"],list): raise ValueError(f"required_nodes must be a list: {case['id']}")
        case.setdefault("optional_nodes",[]); case.setdefault("expected_paths",[])
    return data

def evaluate_case(*,returned_ids:set[str],required_ids:set[str],optional_ids:set[str],expected_paths:list[list[str]],returned_edges:set[tuple[str,str]]|None=None)->dict:
    expected=required_ids or optional_ids; recall=len(returned_ids&expected)/len(expected) if expected else 1.0; edges=returned_edges or set()
    path=[all((a,b) in edges or (b,a) in edges for a,b in zip(p,p[1:])) for p in expected_paths]
    return {"recall":recall,"hit_rate":float(bool(returned_ids&expected)) if expected else 1.0,"path_accuracy":statistics.mean(path) if path else 1.0}

def p95(values): return sorted(values)[max(0,min(len(values)-1,int(len(values)*.95)-1))] if values else 0.0
def run_variant(graph,cases,variant,budget,top_k,max_hops,repeats):
    values={"recall":[],"hit_rate":[],"path_accuracy":[],"latency":[],"tokens":[]}; budget_ok=True
    for case in cases:
        samples=[]
        for _ in range(repeats):
            start=time.perf_counter(); result=context_subgraph(case["question"],graph,max_hops=max_hops,top_k=top_k,token_budget=budget,**VARIANTS[variant]); samples.append((time.perf_counter()-start)*1000)
        selected_edges={(e["from"],e["to"]) for e in result["edges"]}
        path_edges={(e["from"],e["to"]) for n in result["nodes"] for e in n.get("path_edges",[])}
        metric=evaluate_case(returned_ids={n["id"] for n in result["nodes"]},required_ids=set(case["required_nodes"]),optional_ids=set(case["optional_nodes"]),expected_paths=case["expected_paths"],returned_edges=selected_edges|path_edges)
        for key in ("recall","hit_rate","path_accuracy"): values[key].append(metric[key])
        values["latency"]+=samples; values["tokens"].append(result["tokens_used"]); budget_ok &= result["tokens_used"]<=budget
    return {"variant":variant,"top_k_recall":round(statistics.mean(values["recall"]),4),"hit_rate":round(statistics.mean(values["hit_rate"]),4),"path_accuracy":round(statistics.mean(values["path_accuracy"]),4),"avg_latency_ms":round(statistics.mean(values["latency"]),3),"p95_latency_ms":round(p95(values["latency"]),3),"avg_context_tokens":round(statistics.mean(values["tokens"]),2),"budget_compliant":bool(budget_ok)}

def run(budget=160,dataset=None,graph=None,top_k=3,max_hops=2,repeats=5):
    data=load_dataset(dataset or DEFAULT_DATASET); graph=graph or GRAPH; rows=[run_variant(graph,data["cases"],v,budget,top_k,max_hops,repeats) for v in VARIANTS]; named={r["variant"]:r for r in rows}; base,full=named["keyword"],named["full"]
    return {"dataset":data.get("metadata",{}),"cases":len(data["cases"]),"token_budget":budget,"top_k":top_k,"max_hops":max_hops,"repeats":repeats,"raw_graph_tokens":count_tokens(json.dumps(graph,ensure_ascii=False)),"variants":rows,"full_vs_keyword":{"absolute_recall_change":round(full["top_k_recall"]-base["top_k_recall"],4),"relative_recall_change":round((full["top_k_recall"]-base["top_k_recall"])/base["top_k_recall"],4) if base["top_k_recall"] else None}}

def markdown_report(result):
    lines=["# Context Subgraph Benchmark","",f"- Dataset: `{result['dataset'].get('name','unnamed')}` ({result['dataset'].get('kind','unspecified')})",f"- Cases: {result['cases']}",f"- Budget / K / hops: {result['token_budget']} / {result['top_k']} / {result['max_hops']}","","| Variant | Recall@K | Hit Rate | Path accuracy | Avg ms | P95 ms | Budget OK |","|---|---:|---:|---:|---:|---:|---:|"]
    lines += [f"| {r['variant']} | {r['top_k_recall']:.4f} | {r['hit_rate']:.4f} | {r['path_accuracy']:.4f} | {r['avg_latency_ms']:.3f} | {r['p95_latency_ms']:.3f} | {r['budget_compliant']} |" for r in result["variants"]]
    d=result["full_vs_keyword"]; lines += ["",f"Full vs keyword absolute Recall@K change: {d['absolute_recall_change']:.4f}",f"Full vs keyword relative Recall@K change: {d['relative_recall_change'] if d['relative_recall_change'] is not None else 'n/a'}","","Results apply only to this dataset and configuration."]
    return "\n".join(lines)+"\n"

def main():
    p=argparse.ArgumentParser(); p.add_argument("--budget",type=int,default=160); p.add_argument("--dataset"); p.add_argument("--graph",help="Path to a graph.json built from the evaluated repository"); p.add_argument("--report"); p.add_argument("--json-out"); p.add_argument("--top-k",type=int,default=3); p.add_argument("--max-hops",type=int,default=2); p.add_argument("--repeats",type=int,default=5); a=p.parse_args()
    graph=json.loads(Path(a.graph).read_text(encoding="utf-8")) if a.graph else None
    result=run(max(1,a.budget),a.dataset,graph=graph,top_k=max(1,a.top_k),max_hops=max(0,a.max_hops),repeats=max(1,a.repeats)); payload=json.dumps(result,ensure_ascii=False,indent=2); print(payload)
    if a.json_out: Path(a.json_out).write_text(payload+"\n",encoding="utf-8")
    if a.report: Path(a.report).write_text(markdown_report(result),encoding="utf-8")
if __name__=="__main__": main()
