'use client';

import React, { useMemo, useRef } from 'react';
import { ReactFlow, Background, Controls, Node, Edge, ReactFlowProvider, BackgroundVariant } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { CustomServiceNode } from './CustomServiceNode';
import { ArchitectureSummary } from '../types';
import { toPng } from 'html-to-image';
import { Download } from 'lucide-react';
import { motion } from 'framer-motion';

interface Props {
  architecture: ArchitectureSummary | null;
}

const nodeTypes = {
  customService: CustomServiceNode,
};

function CanvasInner({ architecture }: Props) {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);

  const nodes: Node[] = useMemo(() => {
    if (!architecture) return [];
    
    return architecture.nodes.map((n, i) => {
      const row = Math.floor(i / 3);
      const col = i % 3;
      return {
        id: n.id,
        type: 'customService',
        position: { x: col * 280 + 50, y: row * 180 + 50 },
        data: {
          label: n.label,
          type: n.type,
          description: n.description,
          cost: n.monthly_cost_estimate,
        },
      };
    });
  }, [architecture]);

  const edges: Edge[] = useMemo(() => {
    if (!architecture) return [];
    return architecture.edges.map((e, i) => ({
      id: `e-${e.source}-${e.target}-${i}`,
      source: e.source,
      target: e.target,
      label: e.label,
      animated: true,
      style: { stroke: '#3b82f6', strokeWidth: 2 },
    }));
  }, [architecture]);

  const downloadImage = () => {
    if (reactFlowWrapper.current === null) return;
    
    toPng(reactFlowWrapper.current, {
      backgroundColor: '#020617', // Match slate-950
      filter: (node) => {
        if (node?.classList?.contains('react-flow__panel')) return false;
        return true;
      },
    })
    .then((dataUrl) => {
      const a = document.createElement('a');
      a.setAttribute('download', 'aws-architecture.png');
      a.setAttribute('href', dataUrl);
      a.click();
    })
    .catch((err) => {
      console.error('Failed to export image', err);
    });
  };

  if (!architecture) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-slate-950 text-slate-500">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          Describe your architecture on the left to generate an interactive diagram.
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="h-full w-full relative" 
      ref={reactFlowWrapper}
    >
      <ReactFlow 
        colorMode="dark"
        nodes={nodes} 
        edges={edges} 
        nodeTypes={nodeTypes} 
        fitView
        className="bg-slate-950"
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={2} color="#1e293b" />
        <Controls className="!bg-slate-800 !border-slate-700 !fill-slate-200 shadow-xl" showInteractive={false} />
      </ReactFlow>
      
      <button 
        onClick={downloadImage}
        className="absolute top-4 right-4 z-10 bg-slate-800 border border-slate-700 text-slate-200 px-4 py-2 shadow-lg shadow-black/50 rounded-lg flex items-center gap-2 hover:bg-slate-700 hover:text-white active:scale-95 transition-all duration-200 font-medium text-sm"
      >
        <Download size={16} /> Export as PNG
      </button>
    </motion.div>
  );
}

export function ArchitectureCanvas({ architecture }: Props) {
  return (
    <ReactFlowProvider>
      <CanvasInner architecture={architecture} />
    </ReactFlowProvider>
  );
}
