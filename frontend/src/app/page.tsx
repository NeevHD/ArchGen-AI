'use client';

import Link from 'next/link';
import { ArrowRight, Brain, Image as ImageIcon, Layers } from 'lucide-react';
import { motion } from 'framer-motion';

export default function LandingPage() {
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.2 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  return (
    <main className="min-h-full flex flex-col items-center justify-center p-8 pb-20 max-w-5xl mx-auto">
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="text-center space-y-6 max-w-3xl"
      >
        <motion.h1 variants={itemVariants} className="text-5xl font-extrabold text-white tracking-tight">
          Design Cloud Architectures <span className="text-blue-500">at the speed of thought.</span>
        </motion.h1>
        <motion.p variants={itemVariants} className="text-xl text-slate-400 leading-relaxed">
          Describe your application requirements in natural language. Our AI will instantly generate an interactive AWS diagram, calculate cost estimates, and provide expert rationale.
        </motion.p>
        <motion.div variants={itemVariants} className="pt-6 flex items-center justify-center gap-4">
          <Link href="/generator" className="bg-blue-600 text-white px-8 py-4 rounded-xl flex items-center gap-2 font-bold text-lg hover:bg-blue-500 active:scale-95 transition-all shadow-lg shadow-blue-900/50">
            Start Generating <ArrowRight size={20} />
          </Link>
          <Link href="/templates" className="bg-slate-800 border border-slate-700 text-slate-200 px-8 py-4 rounded-xl font-bold text-lg hover:bg-slate-700 active:scale-95 transition-all shadow-sm">
            Browse Templates
          </Link>
        </motion.div>
      </motion.div>

      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-24"
      >
        <motion.div variants={itemVariants}>
          <FeatureCard 
            icon={<Brain size={32} className="text-purple-400" />}
            title="Smart AI Generation"
            description="Powered by Gemini Pro, we ensure highly available, scalable, and secure best-practice architectures."
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <FeatureCard 
            icon={<ImageIcon size={32} className="text-blue-400" />}
            title="Interactive Exportable Diagrams"
            description="Drag and drop nodes on a React Flow canvas. Export your finished architecture as a high-quality PNG."
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <FeatureCard 
            icon={<Layers size={32} className="text-green-400" />}
            title="Alternatives & Pricing"
            description="Not sure what you need? We suggest alternative architectures and provide transparent monthly cost estimates."
          />
        </motion.div>
      </motion.div>
    </main>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-sm flex flex-col items-start text-left hover:border-slate-600 hover:bg-slate-800/80 transition-all duration-300">
      <div className="bg-slate-950 p-3 rounded-lg mb-4 shadow-inner">{icon}</div>
      <h3 className="text-xl font-bold text-slate-100 mb-2">{title}</h3>
      <p className="text-slate-400 leading-relaxed">{description}</p>
    </div>
  );
}
