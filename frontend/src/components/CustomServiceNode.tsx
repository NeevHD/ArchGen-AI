import { Handle, Position } from '@xyflow/react';
import { Server, Database, Globe, Cpu, Cloud, Box, ShieldCheck, Zap } from 'lucide-react';
import React from 'react';

const iconMap: Record<string, React.ReactNode> = {
  EC2: <Server size={20} className="text-orange-400" />,
  RDS: <Database size={20} className="text-blue-400" />,
  S3: <Box size={20} className="text-green-400" />,
  Lambda: <Cpu size={20} className="text-orange-500" />,
  VPC: <Cloud size={20} className="text-slate-400" />,
  'API Gateway': <Globe size={20} className="text-purple-400" />,
  DynamoDB: <Zap size={20} className="text-blue-500" />,
  Macie: <ShieldCheck size={20} className="text-red-400" />
};

export function CustomServiceNode({ data }: { data: { type: string; label: string; } }) {
  const Icon = iconMap[data.type] || <Cloud size={20} className="text-slate-400" />;

  return (
    <div className="px-4 py-3 shadow-lg shadow-black/40 rounded-xl bg-slate-800 border border-slate-700 flex flex-col min-w-[160px] hover:border-blue-500/50 hover:shadow-blue-900/20 transition-all duration-300 group">
      <Handle type="target" position={Position.Top} className="w-12 h-2 !bg-blue-500 !border-none !rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="flex items-center gap-3 mb-1.5">
        <div className="p-1.5 bg-slate-900/50 rounded-lg group-hover:scale-110 transition-transform duration-300">
          {Icon}
        </div>
        <div className="font-bold text-sm text-slate-100">{data.label}</div>
      </div>
      <div className="text-xs text-slate-400 font-medium">{data.type}</div>
      <Handle type="source" position={Position.Bottom} className="w-12 h-2 !bg-blue-500 !border-none !rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}
