import { useState, useCallback } from 'react';
import { 
  ReactFlow, Background, Controls, addEdge, useNodesState, useEdgesState,
} from '@xyflow/react';
import type { Node, Edge, Connection } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { detectDeadlock } from './detectDeadlock';
import { runBankers } from './bankers';

const initialNodes: Node[] = [];
const initialEdges: Edge[] = [];

export default function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [processCount, setProcessCount] = useState(1);
  const [resourceCount, setResourceCount] = useState(1);
  
  const [deadlockStatus, setDeadlockStatus] = useState<string>('System is safe.');
  const [bankerStatus, setBankerStatus] = useState<string>('');
  const [bankerSteps, setBankerSteps] = useState<string[]>([]);

  const avail = [3, 3, 2];
  const maxM = [[7, 5, 3], [3, 2, 2], [9, 0, 2], [2, 2, 2], [4, 3, 3]];
  const alloc = [[0, 1, 0], [2, 0, 0], [3, 0, 2], [2, 1, 1], [0, 0, 2]];

  const addProcess = () => {
    const newNode: Node = {
      id: `P${processCount}`,
      data: { label: `P${processCount}` },
      position: { x: 100, y: 100 + processCount * 100 },
      style: { background: '#3b82f6', color: 'white', borderRadius: '50%', width: 60, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }
    };
    setNodes((nds) => [...nds, newNode]);
    setProcessCount((c) => c + 1);
  };

  const addResource = () => {
    const newNode: Node = {
      id: `R${resourceCount}`,
      data: { label: `R${resourceCount}` },
      position: { x: 400, y: 100 + resourceCount * 100 },
      style: { background: '#22c55e', color: 'white', width: 60, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }
    };
    setNodes((nds) => [...nds, newNode]);
    setResourceCount((c) => c + 1);
  };

  const onConnect = useCallback((params: Connection) => {
    const isRequest = params.source?.startsWith('P') && params.target?.startsWith('R');
    const newEdge: Edge = {
      ...params,
      id: `edge-${params.source}-${params.target}`,
      animated: isRequest,
      style: { stroke: isRequest ? '#ef4444' : '#6b7280', strokeWidth: 2, strokeDasharray: isRequest ? '5,5' : 'none' },
      label: isRequest ? 'Request' : 'Assign',
      labelStyle: { fontSize: 12, fill: '#333' },
      labelBgStyle: { fill: '#fff', fillOpacity: 0.8 }
    };
    setEdges((eds) => addEdge(newEdge, eds));
  }, [setEdges]);

  const checkDeadlock = () => {
    const result = detectDeadlock(nodes, edges);
    if (result.deadlocked) {
      setDeadlockStatus(`DEADLOCK DETECTED! Cycle: ${result.cycle.join(' -> ')}`);
      setNodes((nds) => nds.map(node => {
        if (result.cycle.includes(node.id)) {
          return { ...node, style: { ...node.style, background: '#ef4444', border: '2px solid #b91c1c' } };
        }
        return node;
      }));
    } else {
      setDeadlockStatus('No deadlock detected. System is safe.');
      setNodes((nds) => nds.map(node => {
        if (node.id.startsWith('P')) return { ...node, style: { ...node.style, background: '#3b82f6', border: 'none' } };
        if (node.id.startsWith('R')) return { ...node, style: { ...node.style, background: '#22c55e', border: 'none' } };
        return node;
      }));
    }
  };

  const handleRunBankers = () => {
    const result = runBankers(avail, maxM, alloc);
    if (result.safe) {
      setBankerStatus(`SAFE! Sequence: ${result.sequence.map(p => `P${p}`).join(' -> ')}`);
    } else {
      setBankerStatus('UNSAFE! No safe sequence exists.');
    }
    setBankerSteps(result.steps);
  };

  // --- PRESET SCENARIOS ---
  const loadScenario = (e: any) => {
    const scenario = e.target.value;
    setBankerStatus('');
    setBankerSteps([]);
    
    if (scenario === 'deadlock') {
      // Classic Deadlock
      setNodes([
        { id: 'P1', data: { label: 'P1' }, position: { x: 100, y: 100 }, style: { background: '#3b82f6', color: 'white', borderRadius: '50%', width: 60, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' } },
        { id: 'P2', data: { label: 'P2' }, position: { x: 100, y: 250 }, style: { background: '#3b82f6', color: 'white', borderRadius: '50%', width: 60, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' } },
        { id: 'R1', data: { label: 'R1' }, position: { x: 400, y: 100 }, style: { background: '#22c55e', color: 'white', width: 60, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' } },
        { id: 'R2', data: { label: 'R2' }, position: { x: 400, y: 250 }, style: { background: '#22c55e', color: 'white', width: 60, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' } },
      ]);
      setEdges([
        { id: 'e1', source: 'R1', target: 'P1', label: 'Assign', style: { stroke: '#6b7280', strokeWidth: 2 } },
        { id: 'e2', source: 'R2', target: 'P2', label: 'Assign', style: { stroke: '#6b7280', strokeWidth: 2 } },
        { id: 'e3', source: 'P1', target: 'R2', label: 'Request', animated: true, style: { stroke: '#ef4444', strokeWidth: 2, strokeDasharray: '5,5' } },
        { id: 'e4', source: 'P2', target: 'R1', label: 'Request', animated: true, style: { stroke: '#ef4444', strokeWidth: 2, strokeDasharray: '5,5' } },
      ]);
      setDeadlockStatus('System is safe.');
    } else if (scenario === 'safe') {
      // Safe State (No Cycle)
      setNodes([
        { id: 'P1', data: { label: 'P1' }, position: { x: 100, y: 100 }, style: { background: '#3b82f6', color: 'white', borderRadius: '50%', width: 60, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' } },
        { id: 'P2', data: { label: 'P2' }, position: { x: 100, y: 250 }, style: { background: '#3b82f6', color: 'white', borderRadius: '50%', width: 60, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' } },
        { id: 'R1', data: { label: 'R1' }, position: { x: 400, y: 100 }, style: { background: '#22c55e', color: 'white', width: 60, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' } },
      ]);
      setEdges([
        { id: 'e1', source: 'R1', target: 'P1', label: 'Assign', style: { stroke: '#6b7280', strokeWidth: 2 } },
        { id: 'e2', source: 'P2', target: 'R1', label: 'Request', animated: true, style: { stroke: '#ef4444', strokeWidth: 2, strokeDasharray: '5,5' } },
      ]);
      setDeadlockStatus('System is safe.');
    } else if (scenario === 'clear') {
      setNodes([]);
      setEdges([]);
      setDeadlockStatus('System is safe.');
    }
  };

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex' }}>
      
      {/* MAIN GRAPH AREA */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '10px', background: '#1e293b', display: 'flex', gap: '10px', color: 'white', alignItems: 'center' }}>
          
          {/* SCENARIO DROPDOWN */}
          <select onChange={loadScenario} style={{ padding: '8px', borderRadius: '4px', background: '#334155', color: 'white', border: '1px solid #475569' }}>
            <option value="">-- Load Scenario --</option>
            <option value="deadlock">Deadlock Scenario (Cycle)</option>
            <option value="safe">Safe Scenario (No Cycle)</option>
            <option value="clear">Clear All</option>
          </select>

          <button onClick={addProcess} style={{ padding: '8px 16px', background: '#3b82f6', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>+ Add P</button>
          <button onClick={addResource} style={{ padding: '8px 16px', background: '#22c55e', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>+ Add R</button>
          <button onClick={checkDeadlock} style={{ padding: '8px 16px', background: '#f59e0b', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer', fontWeight: 'bold', marginLeft: '20px' }}>⚠️ Check Deadlock</button>
          
          <div style={{ marginLeft: 'auto', padding: '8px', background: '#334155', borderRadius: '4px' }}>{deadlockStatus}</div>
        </div>
        
        <div style={{ flex: 1 }}>
          <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} fitView>
            <Background />
            <Controls />
          </ReactFlow>
        </div>
      </div>

      {/* SIDE PANEL - BANKER'S ALGORITHM */}
      <div style={{ width: '350px', background: '#f8fafc', borderLeft: '1px solid #cbd5e1', padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px', overflowY: 'auto' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 'bold', color: '#1e293b' }}>Banker's Algorithm</h2>
        
        <div style={{ fontSize: '13px', color: '#475569', background: '#e2e8f0', padding: '10px', borderRadius: '5px' }}>
          <strong>Available:</strong> [3, 3, 2]<br/>
          (Using standard textbook matrices)
        </div>

        <button onClick={handleRunBankers} style={{ padding: '12px', background: '#8b5cf6', border: 'none', borderRadius: '6px', color: 'white', fontWeight: 'bold', cursor: 'pointer', fontSize: '16px' }}>
          ▶ Run Safety Check
        </button>

        {bankerStatus && (
          <div style={{ padding: '15px', background: bankerStatus.includes('SAFE') && !bankerStatus.includes('UNSAFE') ? '#dcfce7' : '#fee2e2', color: bankerStatus.includes('SAFE') && !bankerStatus.includes('UNSAFE') ? '#166534' : '#991b1b', borderRadius: '6px', fontSize: '14px', fontWeight: 'bold' }}>
            {bankerStatus}
          </div>
        )}

        {bankerSteps.length > 0 && (
          <div style={{ marginTop: '10px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>Work Table Trace:</h3>
            <ul style={{ fontSize: '12px', color: '#334155', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {bankerSteps.map((step, idx) => <li key={idx}>{step}</li>)}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}