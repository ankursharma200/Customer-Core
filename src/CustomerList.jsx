import React, { useState, useEffect, useCallback, useRef } from 'react';
import { db } from './db';
import { useDebounce } from './useDebounce'; 
import { useVirtualizer } from '@tanstack/react-virtual'; 

const ROW_HEIGHT = 50; 

const formatCount = (count) => {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(0)} M`;
  }
  if (count >= 1000) {
    return `${(count / 1000).toFixed(0)} K`;
  }
  return count.toLocaleString();
};

const searchCollection = async (term) => {
  const [nameKeys, emailKeys, phoneKeys] = await Promise.all([
    db.customers.where('name').startsWithIgnoreCase(term).primaryKeys(),
    db.customers.where('email').startsWithIgnoreCase(term).primaryKeys(),
    db.customers.where('phone').startsWithIgnoreCase(term).primaryKeys(),
  ]);
  const allKeys = new Set([...nameKeys, ...emailKeys, ...phoneKeys]);
  return db.customers.where('id').anyOf([...allKeys]);
};

// The main component
function CustomerList() {
  const [searchTerm, setSearchTerm] = useState('');
  const [sort, setSort] = useState({ key: 'name', order: 'asc' });
  const [showFilters, setShowFilters] = useState(false); 
  
  const debouncedSearch = useDebounce(searchTerm, 250); 
  
  const [loadedData, setLoadedData] = useState(new Map());
  const [totalItemCount, setTotalItemCount] = useState(0);



  // 1. QUERY FOR TOTAL COUNT
  useEffect(() => {
    const fetchCount = async () => {
      let collection;
      if (debouncedSearch) {
        collection = await searchCollection(debouncedSearch);
      } else {
        collection = db.customers;
      }
      const count = await collection.count();
      setTotalItemCount(count);
      setLoadedData(new Map()); 
    };
    fetchCount();
  }, [debouncedSearch, sort]); 

  // 2. FUNCTION TO LOAD A PAGE
  const loadItems = useCallback(async (startIndex, stopIndex) => {
    const itemsToFetch = [];
    for (let i = startIndex; i <= stopIndex; i++) {
      if (!loadedData.has(i)) {
        itemsToFetch.push(i);
      }
    }
    if (itemsToFetch.length === 0) {
      return;
    }
    const minIndex = itemsToFetch[0];
    const maxIndex = itemsToFetch[itemsToFetch.length - 1];

    const indexedKeys = ['name', 'email', 'phone']; 
    const isIndexedSort = indexedKeys.includes(sort.key);

    let items;
    let baseCollection;

    if (debouncedSearch) {
      baseCollection = await searchCollection(debouncedSearch);
    } else {
      baseCollection = db.customers;
    }
  

    if (!debouncedSearch && isIndexedSort) {
      console.log("Using fast path: orderBy().offset().limit()");
      let sortedCollection = baseCollection.orderBy(sort.key);
      if (sort.order === 'desc') {
        sortedCollection = sortedCollection.reverse();
      }
      items = await sortedCollection
        .offset(minIndex)
        .limit(maxIndex - minIndex + 1)
        .toArray();
    } 
    else {
      console.log("Using compatibility path: sortBy().slice()");
      const collectionToSort = (baseCollection === db.customers) 
        ? baseCollection.toCollection() 
        : baseCollection;
      
      const sortedArray = await collectionToSort.sortBy(sort.key); 
   
      
      if (sort.order === 'desc') {
        sortedArray.reverse();
      }
      
      items = sortedArray.slice(minIndex, maxIndex + 1);
    }
      
    setLoadedData(prevData => {
      const newData = new Map(prevData);
      items.forEach((item, index) => {
        newData.set(minIndex + index, item); 
      });
      return newData;
    });
  }, [debouncedSearch, sort, loadedData]); 


  const parentRef = useRef(null); 
  const rowVirtualizer = useVirtualizer({
    count: totalItemCount, 
    getScrollElement: () => parentRef.current, 
    estimateSize: () => ROW_HEIGHT, 
    overscan: 10,
  });

  useEffect(() => {
    const virtualItems = rowVirtualizer.getVirtualItems();    
    if (!virtualItems || virtualItems.length === 0) {
      return;
    }
    const startIndex = virtualItems[0].index;
    const stopIndex = virtualItems[virtualItems.length - 1].index;
    
    loadItems(startIndex, stopIndex);
  }, [rowVirtualizer.getVirtualItems(), loadItems]); 

  const handleSort = (key) => {
    setSort(prevSort => {
      if (prevSort.key === key) {
        return { key: key, order: prevSort.order === 'asc' ? 'desc' : 'asc' };
      }
      return { key: key, order: 'asc' };
    });
  };
  
  const getSortArrow = (key) => {
    if (sort.key !== key) return '';
    return sort.order === 'asc' ? ' ▲' : ' ▼';
  };

  return (
    <div className="Container">
      <div className="ListHeader">
        <h2>
          All Customers 
          <span className="ListCount">{formatCount(totalItemCount)}</span>
        </h2>
      </div>
      <div className="Controls">
        <input 
          type="text" 
          className="SearchInput"
          placeholder="Search by name, email, or phone..."
          onChange={(e) => setSearchTerm(e.target.value)}
          defaultValue={searchTerm}
        />
        <div className="FilterArea">
          <button className="FilterButton" onClick={() => setShowFilters(!showFilters)}>
            Add Filter
          </button>
          {showFilters && (
            <div className="FilterDropdown">
              <div>Filter 1 (No logic)</div>
              <div>Filter 2 (No logic)</div>
              <div>Filter 3 (No logic)</div>
            </div>
          )}
        </div>
      </div>
      <div className="Header">
        <div className="Cell Cell--checkbox">
          <input type="checkbox" className="HeaderCheckbox" />
        </div>
        <div className="Cell" onClick={() => handleSort('name')}>
          Customer Name {getSortArrow('name')}
        </div>
        <div className="Cell" onClick={() => handleSort('score')}>
          Score {getSortArrow('score')}
        </div>
        <div className="Cell" onClick={() => handleSort('email')}>
          Email {getSortArrow('email')}
        </div>
        <div className="Cell" onClick={() => handleSort('phone')}>
          Phone {getSortArrow('phone')}
        </div>
        <div className="Cell" onClick={() => handleSort('lastMessageAt')}>
          Last Message {getSortArrow('lastMessageAt')}
        </div>
        <div className="Cell" onClick={() => handleSort('addedBy')}>
          Added By {getSortArrow('addedBy')}
        </div>
      </div>
      <div ref={parentRef} className="ListContainer">
        <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }}>
          
          {rowVirtualizer.getVirtualItems().map(virtualItem => {
            const item = loadedData.get(virtualItem.index);
            
            return (
              <div
                key={virtualItem.key}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${virtualItem.size}px`,
                  transform: `translateY(${virtualItem.start}px)`, 
                }}
              >
                {!item ? (
                  <div className="Row">
                     <div className="Cell Cell--checkbox">
                       <input type="checkbox" className="RowCheckbox" disabled />
                     </div>
                     <div className="Cell" style={{ backgroundColor: '#f0f0f0' }}>&nbsp;</div>
                     <div className="Cell" style={{ backgroundColor: '#f0f0f0' }}>&nbsp;</div>
                     <div className="Cell" style={{ backgroundColor: '#f0f0f0' }}>&nbsp;</div>
                     <div className="Cell" style={{ backgroundColor: '#f0f0f0' }}>&nbsp;</div>
                     <div className="Cell" style={{ backgroundColor: '#f0f0f0' }}>&nbsp;</div>
                     <div className="Cell" style={{ backgroundColor: '#f0f0f0' }}>&nbsp;</div>
                  </div>
                ) : (
                  <div className="Row">
                    <div className="Cell Cell--checkbox">
                      <input type="checkbox" className="RowCheckbox" />
                    </div>
                    <div className="Cell Cell--customer-name">
                      <svg className="ProfileIcon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                      </svg>
                      <span title={item.name}>{item.name}</span>
                    </div>
                    <div className="Cell">{item.score}</div>
                    <div className="Cell" title={item.email}>{item.email}</div>
                    <div className="Cell">{item.phone}</div>
                    <div className="Cell">{item.lastMessageAt.toLocaleDateString()}</div>
                    <div className="Cell" title={item.addedBy}>{item.addedBy}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default CustomerList;