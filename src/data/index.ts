/**
 * Data Source Entry Point
 *
 * This is the SINGLE file to change when swapping from
 * mock data to real hardware. The rest of the application
 * imports only from this file.
 */

export { mockDataSource as dataSource } from './mockData';

// To swap to real hardware, replace the line above with:
// export { hardwareDataSource as dataSource } from './hardwareData';
