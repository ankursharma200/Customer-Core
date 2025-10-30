# Customer List

This is a solution for the frontend assignment, which implements a high-performance list capable of handling 1 million records.

It uses **React + Vite** with **Dexie.js** (for IndexedDB) and **@tanstack/react-virtual** for list virtualization.

## Features

* **1M Record Database:** Uses IndexedDB (via Dexie) to store and query 1 million customer records without freezing the main thread.
* **Virtualization:** Uses `@tanstack/react-virtual` to render only the visible rows, ensuring smooth 60fps scrolling.
* **Debounced Search:** Searches on the `name` field, debounced by 250ms.
* **Client-Side Sort:** Clicking any column header sorts the list instantly.
* **Plain CSS:** Styled with plain CSS, including a sticky header and row-hover effects.

## How to Run

1.  **Clone/Download and navigate to the project directory.**

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Run the app:**
    ```bash
    npm run dev
    ```

4.  **Generate Data (One-Time Step):**
    * On first load, the app will not have any data. You must temporarily add the `<DataGenerator />` component to `src/App.jsx` to populate the database.
    * *(Note: You'll want to add this back in for them to test it, then tell them to remove it after.)*