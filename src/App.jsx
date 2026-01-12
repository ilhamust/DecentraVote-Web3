import { useEffect, useState } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "./contracts";
import "./App.css";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

function App() {
  const [contract, setContract] = useState(null);
  const [wallet, setWallet] = useState("");
  const [name, setName] = useState("");
  const [nameSaved, setNameSaved] = useState(false);
  
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [voters, setVoters] = useState([]);

  /* =====================
     DATA LOADING LOGIC
     ===================== */
  async function connectWallet() {
    if (!window.ethereum) {
      alert("MetaMask tidak ditemukan");
      return;
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();

      // Update name to Supabase
      if (name) {
        await fetch(`${SUPABASE_URL}/rest/v1/voters`, {
          method: "POST",
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            "Content-Type": "application/json",
            Prefer: "resolution=merge-duplicates"
          },
          body: JSON.stringify({ address, name })
        });
      }

      const ctr = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      setWallet(address);
      setContract(ctr);
    } catch (err) {
      console.error("Wallet connection failed", err);
    }
  }

  async function loadCandidates() {
    if (!contract) return;
    try {
      const count = await contract.getCandidatesCount();
      const list = [];
      for (let i = 0; i < count; i++) {
        const [candidateName, voteCount] = await contract.getCandidate(i);
        list.push({
          index: i,
          name: candidateName,
          voteCount: Number(voteCount), // Convert BigInt to Number for display
        });
      }
      setCandidates(list);
    } catch (err) {
      console.error("Error loading candidates", err);
    }
  }

  async function loadVoters() {
    if (!contract) return;
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/voters?select=address,name`, {
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
      });
      if (response.ok) {
        const data = await response.json();
        // Check hasVoted status for each voter
        const votersWithStatus = await Promise.all(
          data.map(async (voter) => {
            try {
              const hasVoted = await contract.hasVoted(voter.address);
              return { ...voter, hasVoted };
            } catch {
              return { ...voter, hasVoted: false };
            }
          })
        );
        // Only show confirmed voters who have actually voted on-chain
        setVoters(votersWithStatus.filter(v => v.hasVoted));
      }
    } catch (err) {
      console.error("Error loading voters", err);
    }
  }

  async function vote(index) {
    if (!contract) return;
    try {
      setLoading(true);
      const tx = await contract.vote(index);
      await tx.wait();
      await loadCandidates();
      await loadVoters();
      alert("Suara Anda berhasil direkam!");
    } catch (err) {
      alert(err.reason || err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCandidates();
    loadVoters();
  }, [contract]);

  /* =====================
     RENDER HELPERS
     ===================== */
  const totalVotes = candidates.reduce((acc, curr) => acc + curr.voteCount, 0);

  if (!nameSaved || !wallet) {
    return (
      <div className="login-container">
        <div className="login-card">
          <h1 className="text-2xl text-blue">DecentraVote Web3</h1>
          <p className="text-gray mb-4">Platform Voting Terdesentralisasi</p>
          
          {!nameSaved ? (
            <>
              <input
                type="text"
                className="input-field"
                placeholder="Masukkan nama lengkap"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button 
                className="btn-primary"
                onClick={() => name.trim() && setNameSaved(true)}
              >
                Lanjut
              </button>
            </>
          ) : (
            <>
              <p className="mb-4">Selamat Datang, <b>{name}</b>!</p>
              <button className="btn-primary" onClick={connectWallet}>
                Hubungkan MetaMask
              </button>
              <button 
                className="btn-outline" 
                onClick={() => setNameSaved(false)}
                style={{ border: 'none', marginTop: '1rem' }}
              >
                Kembali
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* NAVBAR */}
      <nav className="navbar">
        <div className="nav-brand">
          <div style={{ width: 28, height: 28, background: '#4f46e5', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold' }}>V</div>
          <h2 className="text-xl text-blue" style={{ margin: 0, fontSize: '1.2rem' }}>DecentraVote <span style={{color:'#6b7280', fontWeight: 400}}>Web3</span></h2>
        </div>

        <div className="nav-user">
          <div className="user-badge">
            <div className="avatar-placeholder">{name.charAt(0).toUpperCase()}</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{name}</div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                {wallet.slice(0, 6)}...{wallet.slice(-4)}
              </div>
            </div>
          </div>
          <button 
            className="btn-danger-outline" 
            style={{ fontSize: '0.85rem', padding: '0.4rem 0.8rem' }}
            onClick={() => window.location.reload()}
          >
            Keluar
          </button>
        </div>
      </nav>

      {/* MAIN CONTENT */}
      <main className="main-content">
          <div className="dashboard-desktop">
            
            {/* 1. SECTION TOP: LIST VOTE (Daftar Kandidat) */}
            <div className="card-panel" style={{ border: '1px solid #e0e7ff', background: 'linear-gradient(to bottom, #ffffff, #fdfdff)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                  <h3 className="text-xl" style={{ margin: 0 }}>Kandidat Terdaftar</h3>
                  <p className="text-gray" style={{ margin: '0.2rem 0 0 0' }}>Silakan berikan suara Anda ke salah satu kandidat di bawah</p>
                </div>
                <button 
                  className="btn-outline" 
                  style={{ fontSize: '0.8rem', padding: '0.3rem 0.8rem' }}
                  onClick={() => loadCandidates()}
                >
                   ↻ Segarkan Data
                </button>
              </div>
              
              <div className="candidates-grid">
                {candidates.map((c) => (
                  <div key={c.index} className="candidate-card-compact">
                    <div className="candidate-img-small">
                      {c.name.charAt(0)}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '1.1rem', marginBottom: '0.2rem' }}>{c.name}</div>
                    <div className="text-gray" style={{fontSize: '0.8rem', marginBottom: '1rem'}}>Kandidat no. {c.index + 1}</div>
                    
                    <button 
                      className="btn-primary"
                      disabled={loading}
                      onClick={() => vote(c.index)}
                      style={{ width: '100%' }}
                    >
                      {loading ? "Memproses Block..." : "VOTE SEKARANG"}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. SECTION BOTTOM: SPLIT VIEW (Results & Voters) */}
            <div className="dashboard-bottom-section">
              
              {/* LEFT: LIVE RESULTS */}
              <div className="card-panel" style={{ height: '100%' }}>
                <h3 className="text-xl mb-3" style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{width: 8, height: 8, borderRadius: '50%', background: '#22c55e'}}></span>
                  Hasil Sementara (Live)
                </h3>
                 <div className="bar-chart">
                  {candidates.map((c) => {
                    const percentage = totalVotes === 0 ? 0 : Math.round((c.voteCount / totalVotes) * 100);
                    return (
                      <div className="bar-row" key={c.index}>
                        <div className="bar-label" style={{ width: '120px', textAlign: 'left', fontWeight: 500 }}>{c.name}</div>
                        <div className="bar-bg">
                          <div className="bar-fill" style={{ width: `${percentage}%` }}></div>
                        </div>
                        <div style={{ width: '80px', fontSize: '14px', textAlign: 'right', color: '#6b7280' }}>
                          <span style={{ fontWeight: 'bold', color: '#111827' }}>{c.voteCount}</span> <span style={{ fontSize: '0.8em'}}>({percentage}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ marginTop: '2rem', paddingTop: '1rem', borderTop: '1px dashed #e5e7eb' }}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6b7280', fontSize: '0.9rem' }}>
                      <span>Total Suara Masuk:</span>
                      <span style={{ fontWeight: 'bold', color: '#4f46e5' }}>{totalVotes} Votes</span>
                   </div>
                </div>
              </div>

              {/* RIGHT: VOTER HISTORY */}
              <div className="card-panel" style={{ height: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h3 className="text-xl" style={{ fontSize: '1.1rem', margin: 0 }}>Riwayat Pemilih ({voters.length})</h3>
                </div>
                
                {voters.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af', border: '1px dashed #e5e7eb', borderRadius: '8px' }}>
                    <p>Belum ada data di blokchain.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', maxHeight: '400px', overflowY: 'auto', paddingRight: '5px' }}>
                    {voters.map((v, i) => (
                      <div key={i} style={{ 
                        background: '#ffffff', 
                        padding: '0.8rem', 
                        borderRadius: '8px',
                        border: '1px solid #f3f4f6',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: 32, height: 32, background: '#e0e7ff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', color: '#4f46e5', fontWeight: 'bold' }}>
                            {v.name.charAt(0)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#374151' }}>{v.name}</div>
                            <div style={{ fontSize: '11px', color: '#9ca3af', fontFamily: 'monospace' }}>{v.address}</div>
                          </div>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#22c55e', background: '#dcfce7', padding: '2px 6px', borderRadius: '4px' }}>
                          Voted
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>
      </main>
    </div>
  );
}

export default App;
