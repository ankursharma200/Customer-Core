import { faker } from '@faker-js/faker';
import { db } from './db';
import { useState } from 'react';

// This component is just a button to fill the DB.

function DataGenerator() {
  const [log, setLog] = useState(['Waiting to start...']);
  const [generating, setGenerating] = useState(false);

  const addLog = (message) => {
    console.log(message);
    setLog(prev => [...prev, message]);
  };
  
  const generateData = async () => {
    setGenerating(true);
    addLog('Generation started. This will take a few minutes...');
    
    // Generate in "chunks" so we don't block the browser
    const chunkSize = 10000;
    const totalRecords = 1000000; 
    
    try {
      for (let i = 0; i < totalRecords / chunkSize; i++) {
        const customers = [];
        for (let j = 0; j < chunkSize; j++) {
          customers.push({
            name: faker.person.fullName(),
            email: faker.internet.email().toLowerCase(),
            phone: faker.phone.number(),
            score: faker.number.int({ min: 0, max: 100 }),
            lastMessageAt: faker.date.past(),
            addedBy: faker.person.firstName(),
            avatar: faker.image.avatar(),
          });
        }
        
     
        await db.customers.bulkAdd(customers);
        addLog(`Added chunk ${i + 1} of ${totalRecords / chunkSize}...`);
      }
      addLog('Data generation complete! You can now remove this component.');
    } catch (error) {
      addLog(`Error: ${error.message}`);
    } finally {
      setGenerating(false);
    }
  };

  const checkCount = async () => {
    const count = await db.customers.count();
    addLog(`Total customers in DB: ${count}`);
    alert(`Total customers in DB: ${count}`);
  };

  return (
    <div style={{ padding: '20px', border: '2px dashed red', margin: '20px' }}>
      <h2>(Temporary) Data Generator</h2>
      <p>
        Click "Generate" ONCE. Wait. It can take a few minutes.
        <br />
        Once done, <strong>remove this component from App.jsx</strong>.
      </p>
      <button onClick={generateData} disabled={generating}>
        {generating ? 'Generating... Please Wait' : 'Generate 1M Customers'}
      </button>
      <button onClick={checkCount} style={{ marginLeft: '10px' }}>
        Check Customer Count
      </button>
      <div style={{ 
        background: '#f4f4f4', 
        height: '200px', 
        overflowY: 'scroll', 
        marginTop: '10px', 
        border: '1px solid #ccc',
        padding: '10px'
      }}>
        {log.map((entry, i) => (
          <div key={i}>{entry}</div>
        ))}
      </div>
    </div>
  );
}

export default DataGenerator;