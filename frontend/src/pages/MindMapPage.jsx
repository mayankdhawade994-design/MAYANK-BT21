import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { Download, FileImage, Network, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import StudyingLoader from '../components/StudyingLoader';

export default function MindMapPage() {
  const [searchParams] = useSearchParams();
  const [topic, setTopic] = useState(searchParams.get('topic') || 'Machine Learning');
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [rawMap, setRawMap] = useState(null);
  const [collapsedIds, setCollapsedIds] = useState(new Set());
  const [selectedNodeInfo, setSelectedNodeInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const flowWrapperRef = useRef(null);

  useEffect(() => {
    api.getDocuments().then(setDocuments).catch(() => {});
  }, []);

  const buildMindMap = useCallback(async (customTopic, docId) => {
    setLoading(true);
    setSelectedNodeInfo(null);
    setCollapsedIds(new Set());
    try {
      const res = await api.generateMindMap({
        topic: (customTopic ?? topic) || undefined,
        document_id: (docId ?? selectedDocId) ? Number(docId ?? selectedDocId) : null,
      });
      setRawMap(res);
    } finally {
      setLoading(false);
    }
  }, [topic, selectedDocId]);

  useEffect(() => {
    buildMindMap(searchParams.get('topic') || 'Machine Learning', '');
  }, []);

  // Recompute React Flow nodes & edges whenever rawMap or collapsedIds change
  useEffect(() => {
    if (!rawMap?.nodes) return;

    const mapById = new Map(rawMap.nodes.map((n) => [n.id, n]));
    const isHidden = (node) => {
      let pid = node.parent_id;
      while (pid) {
        if (collapsedIds.has(pid)) return true;
        pid = mapById.get(pid)?.parent_id;
      }
      return false;
    };

    const visibleNodes = rawMap.nodes.filter((n) => !isHidden(n));
    const depth1 = visibleNodes.filter((n) => n.depth === 1);
    const depth2ByParent = new Map();
    visibleNodes
      .filter((n) => n.depth === 2)
      .forEach((n) => {
        const list = depth2ByParent.get(n.parent_id) || [];
        list.push(n);
        depth2ByParent.set(n.parent_id, list);
      });

    const rfNodes = [];
    const rfEdges = [];

    const root = visibleNodes.find((n) => n.depth === 0);
    if (root) {
      rfNodes.push({
        id: root.id,
        position: { x: 40, y: 220 },
        data: {
          label: (
            <div className="text-center">
              <div className="font-extrabold text-sm">{root.label}</div>
              <div className="text-[10px] opacity-80 mt-0.5">Root Topic</div>
            </div>
          ),
          raw: root,
        },
        style: {
          background: root.color,
          color: '#ffffff',
          borderRadius: '16px',
          padding: '12px 18px',
          border: '2px solid #a5b4fc',
          width: 190,
          boxShadow: '0 10px 25px rgba(49,46,129,0.25)',
        },
      });
    }

    let yCursor = 20;
    depth1.forEach((b) => {
      const children = depth2ByParent.get(b.id) || [];
      const span = Math.max(children.length, 1) * 95;
      const bY = yCursor + span / 2 - 30;
      const isCollapsed = collapsedIds.has(b.id);

      rfNodes.push({
        id: b.id,
        position: { x: 310, y: bY },
        data: {
          label: (
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-xs">{b.label}</span>
              {b.children_ids?.length > 0 && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/25 font-mono">
                  {isCollapsed ? `+${b.children_ids.length}` : '−'}
                </span>
              )}
            </div>
          ),
          raw: b,
        },
        style: {
          background: b.color,
          color: '#ffffff',
          borderRadius: '14px',
          padding: '10px 14px',
          border: 'none',
          width: 210,
          boxShadow: '0 6px 16px rgba(15,23,42,0.14)',
        },
      });

      rfEdges.push({
        id: `e-root-${b.id}`,
        source: 'root',
        target: b.id,
        animated: true,
        style: { stroke: b.color, strokeWidth: 2.5 },
      });

      children.forEach((c, cIdx) => {
        const cY = yCursor + cIdx * 90;
        rfNodes.push({
          id: c.id,
          position: { x: 600, y: cY },
          data: {
            label: <div className="font-semibold text-xs text-slate-800">{c.label}</div>,
            raw: c,
          },
          style: {
            background: '#ffffff',
            borderRadius: '12px',
            padding: '9px 12px',
            border: `2px solid ${c.color}`,
            width: 210,
          },
        });
        rfEdges.push({
          id: `e-${b.id}-${c.id}`,
          source: b.id,
          target: c.id,
          style: { stroke: c.color, strokeWidth: 2 },
        });
      });

      yCursor += span + 24;
    });

    setNodes(rfNodes);
    setEdges(rfEdges);
  }, [rawMap, collapsedIds, setNodes, setEdges]);

  const onNodeClick = useCallback((_, node) => {
    const raw = node.data?.raw;
    if (!raw) return;
    setSelectedNodeInfo(raw);
    if (raw.depth === 1 && raw.children_ids?.length > 0) {
      setCollapsedIds((prev) => {
        const next = new Set(prev);
        if (next.has(raw.id)) next.delete(raw.id);
        else next.add(raw.id);
        return next;
      });
    }
  }, []);

  const exportPNG = async () => {
    if (!flowWrapperRef.current) return;
    const dataUrl = await toPng(flowWrapperRef.current, { backgroundColor: '#f8fafc' });
    const link = document.createElement('a');
    link.download = `${(rawMap?.title || 'mindmap').replace(/\s+/g, '_')}.png`;
    link.href = dataUrl;
    link.click();
  };

  const exportPDF = async () => {
    if (!flowWrapperRef.current) return;
    const dataUrl = await toPng(flowWrapperRef.current, { backgroundColor: '#f8fafc' });
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [1000, 650] });
    pdf.addImage(dataUrl, 'PNG', 20, 20, 960, 610);
    pdf.save(`${(rawMap?.title || 'mindmap').replace(/\s+/g, '_')}.pdf`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-sm flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3 flex-1">
          <div className="min-w-[220px] flex-1">
            <label className="block text-xs font-bold text-slate-600 mb-1">Topic or Concept</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Machine Learning, RAG, Transformers"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div className="min-w-[200px]">
            <label className="block text-xs font-bold text-slate-600 mb-1">Or From Uploaded Notes</label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white outline-none focus:border-indigo-500"
            >
              <option value="">Topic Only (No Document)</option>
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.original_filename}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={() => buildMindMap()}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm hover:from-indigo-700 hover:to-purple-700 transition"
          >
            <Network className="w-4 h-4" /> Generate Mind Map
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportPNG}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
          >
            <FileImage className="w-4 h-4" /> Export PNG
          </button>
          <button
            onClick={exportPDF}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition"
          >
            <Download className="w-4 h-4" /> Export PDF
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div
          ref={flowWrapperRef}
          className="lg:col-span-9 h-[560px] bg-white rounded-2xl border border-indigo-100 shadow-sm overflow-hidden relative"
        >
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <StudyingLoader message="Building interactive mind map..." />
            </div>
          ) : (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={onNodeClick}
              fitView
            >
              <Background color="#e0e7ff" gap={20} />
              <Controls />
              <MiniMap nodeStrokeWidth={3} zoomable pannable />
            </ReactFlow>
          )}
        </div>

        <aside className="lg:col-span-3 bg-white rounded-2xl border border-indigo-100 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-indigo-700">
            <Sparkles className="w-4 h-4" />
            <h2 className="font-extrabold text-sm">Branch Explanation</h2>
          </div>
          {selectedNodeInfo ? (
            <div className="space-y-2">
              <span
                className="inline-block px-2.5 py-1 rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: selectedNodeInfo.color }}
              >
                {selectedNodeInfo.label}
              </span>
              <p className="text-sm text-slate-700 leading-relaxed">{selectedNodeInfo.description}</p>
              {selectedNodeInfo.depth === 1 && (
                <p className="text-xs text-slate-400">
                  Tip: Click this branch node again to expand or collapse its sub-branches.
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500 leading-relaxed">
              Click any node in the mind map to read a simple explanation, or click a main branch to expand/collapse its children. Drag to pan and scroll to zoom.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
