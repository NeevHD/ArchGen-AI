'use client';

import Link from 'next/link';
import { ArrowRight, Box, ShieldCheck, Gamepad2, LineChart } from 'lucide-react';
import { motion } from 'framer-motion';

export default function TemplatesPage() {
  const templates = [
    {
      title: "Fast Gaming Cloud Database",
      icon: <Gamepad2 className="text-orange-400 mb-4" size={36} />,
      description: "A highly scalable architecture optimized for low-latency read/writes using DynamoDB, ElastiCache, and API Gateway for mobile/web gaming.",
      prompt: "I need a fast gaming cloud database, scalable too. Low latency is critical, and we will have bursty traffic."
    },
    {
      title: "Secure Healthcare Data Lake",
      icon: <ShieldCheck className="text-blue-400 mb-4" size={36} />,
      description: "HIPAA-compliant architecture utilizing S3, Macie, KMS encryption, and AWS Glue for secure data analytics.",
      prompt: "Design a secure healthcare data lake architecture that is HIPAA compliant. I need data at rest encryption, audit logging, and a way to run analytics on the stored patient data securely."
    },
    {
      title: "Serverless E-Commerce Backend",
      icon: <Box className="text-purple-400 mb-4" size={36} />,
      description: "Event-driven architecture for a storefront using Lambda, EventBridge, SQS, and DynamoDB. Zero server maintenance.",
      prompt: "I need a fully serverless backend for an e-commerce store. It should handle user auth, a shopping cart, and a checkout queue processing system."
    },
    {
      title: "Real-time Streaming Analytics",
      icon: <LineChart className="text-green-400 mb-4" size={36} />,
      description: "Ingest and process high-throughput telemetry data using Kinesis, Lambda, and OpenSearch.",
      prompt: "Build an architecture for ingesting real-time IoT telemetry data. I need to process the stream with Lambda and visualize it in OpenSearch dashboards."
    }
  ];

  return (
    <main className="p-8 max-w-6xl mx-auto h-full overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-10 text-center md:text-left"
      >
        <h1 className="text-4xl font-extrabold text-white mb-3">Architecture Templates</h1>
        <p className="text-slate-400 text-lg">Select a template to pre-fill the generator with a best-practice prompt.</p>
      </motion.div>

      <motion.div 
        initial="hidden"
        animate="show"
        variants={{
          hidden: { opacity: 0 },
          show: {
            opacity: 1,
            transition: { staggerChildren: 0.1 }
          }
        }}
        className="grid grid-cols-1 md:grid-cols-2 gap-6"
      >
        {templates.map((t, i) => (
          <motion.div 
            variants={{
              hidden: { opacity: 0, scale: 0.95 },
              show: { opacity: 1, scale: 1, transition: { duration: 0.3 } }
            }}
            key={i} 
            className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-sm hover:shadow-xl hover:border-blue-500/50 hover:bg-slate-800/80 transition-all duration-300 group flex flex-col items-start relative overflow-hidden"
          >
            {/* Subtle gradient background effect on hover */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            
            <div className="bg-slate-950 p-4 rounded-xl mb-4 group-hover:scale-110 transition-transform duration-300 shadow-inner">
               {t.icon}
            </div>
            
            <h2 className="text-2xl font-bold text-slate-100 mb-3">{t.title}</h2>
            <p className="text-slate-400 mb-8 flex-1 leading-relaxed">{t.description}</p>
            
            <Link 
              href={`/generator?q=${encodeURIComponent(t.prompt)}`}
              className="mt-auto w-full bg-slate-800 border border-slate-700 text-slate-300 py-3 rounded-xl font-bold flex justify-center items-center gap-2 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-500 active:scale-95 transition-all duration-300 z-10"
            >
              Use Template <ArrowRight size={18} />
            </Link>
          </motion.div>
        ))}
      </motion.div>
    </main>
  );
}
