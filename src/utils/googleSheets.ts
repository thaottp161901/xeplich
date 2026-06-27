/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Employee, DayRequirement, CellValue, ShiftType } from '../types';

interface SheetResponse {
  values?: string[][];
}

interface SpreadsheetMetadata {
  sheets: {
    properties: {
      title: string;
    };
  }[];
}

const DEFAULT_SPREADSHEET_ID = '1HMahxUPyifR5MYHVoZWkOeCcIDk_JVCdFiB_uEsEOfk';

/**
 * Fetch spreadsheet metadata to get the title of the first sheet
 */
export async function getFirstSheetName(accessToken: string, spreadsheetId: string = DEFAULT_SPREADSHEET_ID): Promise<string> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch spreadsheet metadata: ${response.status} - ${errorText}`);
  }

  const data: SpreadsheetMetadata = await response.json();
  if (data.sheets && data.sheets.length > 0) {
    return data.sheets[0].properties.title;
  }
  return 'Sheet1';
}

/**
 * Load employee schedule and ca requirements from Google Sheets
 */
export async function loadFromGoogleSheets(
  accessToken: string,
  spreadsheetId: string = DEFAULT_SPREADSHEET_ID
): Promise<{ employees: Employee[]; requirements: DayRequirement[]; sheetName: string }> {
  const sheetName = await getFirstSheetName(accessToken, spreadsheetId);
  const range = `${sheetName}!A1:I100`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch sheet data: ${response.status} - ${errorText}`);
  }

  const data: SheetResponse = await response.json();
  const rows = data.values || [];

  const employees: Employee[] = [];
  const requirements: DayRequirement[] = [
    { dayIndex: 0, dayLabel: 'Thứ 2', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
    { dayIndex: 1, dayLabel: 'Thứ 3', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
    { dayIndex: 2, dayLabel: 'Thứ 4', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
    { dayIndex: 3, dayLabel: 'Thứ 5', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
    { dayIndex: 4, dayLabel: 'Thứ 6', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
    { dayIndex: 5, dayLabel: 'Thứ 7', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
    { dayIndex: 6, dayLabel: 'Chủ Nhật', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
  ];

  // Let's parse the requirements from the sheet rows (if found)
  // Rows 1-7 usually contain the required shifts block
  for (let i = 0; i < rows.length; i++) {
    const colAValue = rows[i][0]?.trim();
    if (colAValue === 'Thứ 2' || colAValue === 'Thứ 3' || colAValue === 'Thứ 4' || colAValue === 'Thứ 5' || colAValue === 'Thứ 6' || colAValue === 'Thứ 7' || colAValue === 'Chủ Nhật') {
      const dayIndex = colAValue === 'Thứ 2' ? 0 : colAValue === 'Thứ 3' ? 1 : colAValue === 'Thứ 4' ? 2 : colAValue === 'Thứ 5' ? 3 : colAValue === 'Thứ 6' ? 4 : colAValue === 'Thứ 7' ? 5 : 6;
      
      // The next row should define the required numbers
      const nextRow = rows[i + 1];
      if (nextRow && nextRow[0]?.trim().toLowerCase().includes('số ca cần')) {
        // Map: Sáng (col B), S+ (col C), Tr (col D), T (col E), N (col F)
        const sCount = parseInt(nextRow[1]) || 0;
        const sPlusCount = parseInt(nextRow[2]) || 0;
        const trCount = parseInt(nextRow[3]) || 0;
        const tCount = parseInt(nextRow[4]) || 0;
        const nCount = parseInt(nextRow[5]) || 0;

        const reqIndex = requirements.findIndex(r => r.dayIndex === dayIndex);
        if (reqIndex !== -1) {
          requirements[reqIndex].requirements = {
            S: sCount,
            'S+': sPlusCount,
            Tr: trCount,
            T: tCount,
            N: nCount,
          };
        }
      }
    }
  }

  // Parse employees: start from row where column A is employee ID and column B is Name
  // Typically row 8 onwards
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
    const row = rows[rowIndex];
    if (!row || row.length < 2) continue;

    const empId = row[0]?.trim();
    const empName = row[1]?.trim();

    // Verify empId is numeric and non-empty (e.g. "8152")
    if (empId && /^\d+$/.test(empId) && empName) {
      const schedule: { [dayIndex: number]: CellValue } = {};
      
      // Parse days 0 to 6 (columns C to I)
      for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
        const cellVal = row[dayIndex + 2]?.trim() || '';
        // Canonicalize input status/shifts
        if (['OFF', 'P', 'CH', 'S', 'S+', 'Tr', 'T', 'N'].includes(cellVal.toUpperCase())) {
          schedule[dayIndex] = cellVal.toUpperCase() as CellValue;
        } else if (cellVal.toUpperCase() === 'SÁNG') {
          schedule[dayIndex] = 'S';
        } else {
          schedule[dayIndex] = cellVal as CellValue; // keep as is or blank
        }
      }

      employees.push({
        id: empId,
        name: empName,
        schedule,
      });
    }
  }

  return { employees, requirements, sheetName };
}

/**
 * Write employee schedule back to Google Sheets
 * To preserve existing non-employee data, we can update columns C to I for the exact row index of each employee.
 * Or we can fetch the sheet, locate the row index of each employee, and update.
 */
export async function saveToGoogleSheets(
  accessToken: string,
  employees: Employee[],
  spreadsheetId: string = DEFAULT_SPREADSHEET_ID
): Promise<void> {
  const sheetName = await getFirstSheetName(accessToken, spreadsheetId);
  
  // First, let's fetch the spreadsheet values to find the exact row numbers of each employee
  const readRange = `${sheetName}!A1:B100`;
  const getUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(readRange)}`;
  
  const getResponse = await fetch(getUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!getResponse.ok) {
    throw new Error(`Failed to fetch spreadsheet rows to locate employees`);
  }

  const getData: SheetResponse = await getResponse.json();
  const rows = getData.values || [];

  // Create a batch update payload
  const dataToUpdate: { range: string; values: string[][] }[] = [];

  for (const emp of employees) {
    // Find the row index (0-indexed) where Col A matches employee ID
    const rowIndex = rows.findIndex(r => r && r[0]?.trim() === emp.id);
    if (rowIndex !== -1) {
      // Row number in Google Sheets is rowIndex + 1 (1-indexed)
      const rowNum = rowIndex + 1;
      
      // We want to write to columns C to I (Monday to Sunday)
      const range = `${sheetName}!C${rowNum}:I${rowNum}`;
      
      const values = [
        [
          emp.schedule[0] || '',
          emp.schedule[1] || '',
          emp.schedule[2] || '',
          emp.schedule[3] || '',
          emp.schedule[4] || '',
          emp.schedule[5] || '',
          emp.schedule[6] || '',
        ]
      ];

      dataToUpdate.push({ range, values });
    }
  }

  if (dataToUpdate.length === 0) {
    throw new Error('No matching employees found in Google Sheets to update');
  }

  // Execute batch update
  const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`;
  const body = {
    valueInputOption: 'USER_ENTERED',
    data: dataToUpdate,
  };

  const response = await fetch(updateUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to write schedule to Google Sheets: ${response.status} - ${errorText}`);
  }
}
