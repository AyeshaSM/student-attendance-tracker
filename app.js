/**
 * Student Attendance Tracker — Main Application Script
 * ---------------------------------------------------
 * Pure JavaScript (ES Module) handling:
 *  1. Browser LocalStorage persistence (Create, Read, Update, Delete)
 *  2. Navigation between Dashboard, Students, Mark Attendance, and Reports
 *  3. Student Management (Add, Search, Filter, Edit, Delete)
 *  4. Attendance Management with strict duplicate-per-date prevention
 *  5. Automated Attendance Reports & CSV Export
 */

/* ==========================================================================
   1. Constants & LocalStorage Keys
   ========================================================================== */

const STORAGE_KEYS = {
  STUDENTS: 'sat_students',
  ATTENDANCE: 'sat_attendance',
  INITIALIZED: 'sat_initialized',
};

const VIEW_TITLES = {
  dashboard: 'Dashboard',
  students: 'Students',
  attendance: 'Mark Attendance',
  reports: 'Reports',
};

/* ==========================================================================
   2. Application State
   ========================================================================== */

let students = [];
let attendanceRecords = [];
let activeView = 'dashboard';
let activeReportTab = 'summary';
let pendingConfirmAction = null;

/* ==========================================================================
   3. Utility Helper Functions
   ========================================================================== */

/**
 * Returns today's date in local YYYY-MM-DD format.
 * Using local date components avoids UTC timezone off-by-one issues.
 */
function getTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns a past date offset by `daysAgo` in local YYYY-MM-DD format.
 */
function getOffsetDateISO(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Escapes HTML special characters to prevent XSS when rendering user input.
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text ?? '');
  return div.innerHTML;
}

/**
 * Generates a unique ID string for new student or attendance records.
 */
function generateId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Displays a non-intrusive toast message at the bottom-right corner.
 */
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3400);
}

/* ==========================================================================
   4. LocalStorage Persistence (Load, Save, Seed Starter Data)
   ========================================================================== */

/**
 * Loads students and attendance records from browser LocalStorage.
 * Seeds a small starter dataset only on the user's very first visit.
 */
function loadFromStorage() {
  const isInitialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);

  if (!isInitialized) {
    seedSampleData();
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    return;
  }

  try {
    const rawStudents = localStorage.getItem(STORAGE_KEYS.STUDENTS);
    const rawAttendance = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
    students = rawStudents ? JSON.parse(rawStudents) : [];
    attendanceRecords = rawAttendance ? JSON.parse(rawAttendance) : [];
  } catch (error) {
    console.error('Failed to parse LocalStorage data:', error);
    students = [];
    attendanceRecords = [];
  }
}

/**
 * Saves the current students array to LocalStorage.
 */
function saveStudentsToStorage() {
  localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
}

/**
 * Saves the current attendance records array to LocalStorage.
 */
function saveAttendanceToStorage() {
  localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(attendanceRecords));
}

/**
 * Populates initial sample college roster and attendance records
 * so the dashboard and reports are immediately clear on first launch.
 */
function seedSampleData() {
  const today = getTodayISO();
  const yesterday = getOffsetDateISO(1);
  const twoDaysAgo = getOffsetDateISO(2);

  students = [
    { id: 'stu_1', name: 'Aisha Khan', usn: '1MS23CS001', department: 'Computer Science' },
    { id: 'stu_2', name: 'Rohan Sharma', usn: '1MS23CS014', department: 'Computer Science' },
    { id: 'stu_3', name: 'Meera Nair', usn: '1MS23IS008', department: 'Information Science' },
    { id: 'stu_4', name: 'Karthik Rao', usn: '1MS23EC022', department: 'Electronics & Comm.' },
    { id: 'stu_5', name: 'Priya Patel', usn: '1MS23AI005', department: 'Artificial Intelligence' },
    { id: 'stu_6', name: 'Daniel Thomas', usn: '1MS23ME019', department: 'Mechanical' },
  ];

  attendanceRecords = [
    { id: 'att_1', studentId: 'stu_1', date: twoDaysAgo, status: 'Present' },
    { id: 'att_2', studentId: 'stu_2', date: twoDaysAgo, status: 'Present' },
    { id: 'att_3', studentId: 'stu_3', date: twoDaysAgo, status: 'Absent' },
    { id: 'att_4', studentId: 'stu_4', date: twoDaysAgo, status: 'Present' },
    { id: 'att_5', studentId: 'stu_5', date: twoDaysAgo, status: 'Present' },
    { id: 'att_6', studentId: 'stu_6', date: twoDaysAgo, status: 'Present' },

    { id: 'att_7', studentId: 'stu_1', date: yesterday, status: 'Present' },
    { id: 'att_8', studentId: 'stu_2', date: yesterday, status: 'Absent' },
    { id: 'att_9', studentId: 'stu_3', date: yesterday, status: 'Present' },
    { id: 'att_10', studentId: 'stu_4', date: yesterday, status: 'Present' },
    { id: 'att_11', studentId: 'stu_5', date: yesterday, status: 'Present' },
    { id: 'att_12', studentId: 'stu_6', date: yesterday, status: 'Absent' },

    { id: 'att_13', studentId: 'stu_1', date: today, status: 'Present' },
    { id: 'att_14', studentId: 'stu_2', date: today, status: 'Present' },
    { id: 'att_15', studentId: 'stu_3', date: today, status: 'Present' },
    { id: 'att_16', studentId: 'stu_4', date: today, status: 'Absent' },
  ];

  saveStudentsToStorage();
  saveAttendanceToStorage();
}

/* ==========================================================================
   5. Calculations & Data Lookup Helpers
   ========================================================================== */

/**
 * Calculates attendance totals and percentage for a given student ID.
 */
function calculateStudentStats(studentId) {
  const records = attendanceRecords.filter((rec) => rec.studentId === studentId);
  const total = records.length;
  const present = records.filter((rec) => rec.status === 'Present').length;
  const absent = total - present;
  const percentage = total > 0 ? (present / total) * 100 : 0;

  return {
    total,
    present,
    absent,
    percentage,
    percentageText: `${percentage.toFixed(1)}%`,
  };
}

/**
 * Returns the unique list of departments currently represented in the roster.
 */
function getUniqueDepartments() {
  const deptSet = new Set(students.map((s) => s.department));
  return Array.from(deptSet).sort((a, b) => a.localeCompare(b));
}

/**
 * Keeps all department filter dropdowns synchronized with current student departments.
 */
function syncDepartmentFilters() {
  const departments = getUniqueDepartments();
  const filterIds = ['student-dept-filter', 'attendance-dept-filter', 'report-dept-filter'];

  filterIds.forEach((id) => {
    const select = document.getElementById(id);
    if (!select) return;

    const currentValue = select.value || 'all';
    select.innerHTML = '<option value="all">All Departments</option>';

    departments.forEach((dept) => {
      const option = document.createElement('option');
      option.value = dept;
      option.textContent = dept;
      select.appendChild(option);
    });

    select.value = departments.includes(currentValue) ? currentValue : 'all';
  });
}

/**
 * Returns clean inline SVG markup for Present / Absent status indicators.
 */
function getStatusMarkup(status) {
  if (status === 'Present') {
    return `
      <span class="status-label status-present">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        Present
      </span>
    `;
  }

  if (status === 'Absent') {
    return `
      <span class="status-label status-absent">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
        Absent
      </span>
    `;
  }

  return `<span class="status-label status-unmarked">Not Marked</span>`;
}

/* ==========================================================================
   6. Navigation & Responsive Sidebar Drawer
   ========================================================================== */

/**
 * Switches the active application view and re-renders its data.
 */
function switchView(viewName) {
  activeView = viewName;

  // Toggle active view section
  document.querySelectorAll('.view-section').forEach((section) => {
    section.classList.toggle('is-active', section.id === `view-${viewName}`);
  });

  // Update sidebar active state
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('is-active', link.dataset.view === viewName);
  });

  // Update topbar breadcrumb title
  document.getElementById('page-title').textContent = VIEW_TITLES[viewName] || 'Dashboard';

  // Update contextual primary topbar action button
  const topbarBtn = document.getElementById('topbar-primary-btn');
  if (viewName === 'students') {
    topbarBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M9 11l3 3L22 4"></path>
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
      </svg>
      <span>Take Attendance</span>
    `;
  } else if (viewName === 'attendance') {
    topbarBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
      </svg>
      <span>View Reports</span>
    `;
  } else {
    topbarBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M9 11l3 3L22 4"></path>
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
      </svg>
      <span>Take Attendance</span>
    `;
  }

  closeMobileSidebar();
  renderAllViews();
}

function openMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const menuBtn = document.getElementById('mobile-menu-btn');
  sidebar.classList.add('is-open');
  backdrop.classList.add('is-open');
  menuBtn.setAttribute('aria-expanded', 'true');
}

function closeMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const menuBtn = document.getElementById('mobile-menu-btn');
  sidebar.classList.remove('is-open');
  backdrop.classList.remove('is-open');
  menuBtn.setAttribute('aria-expanded', 'false');
}

/* ==========================================================================
   7. Modal Confirmation Dialog
   ========================================================================== */

/**
 * Opens an accessible confirmation dialog instead of native browser confirm().
 */
function openConfirmModal({ title, message, confirmLabel = 'Delete', onConfirm }) {
  const modal = document.getElementById('confirm-modal');
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-message').textContent = message;
  document.getElementById('confirm-ok-btn').textContent = confirmLabel;
  pendingConfirmAction = onConfirm;
  modal.hidden = false;
  document.getElementById('confirm-ok-btn').focus();
}

function closeConfirmModal() {
  const modal = document.getElementById('confirm-modal');
  modal.hidden = true;
  pendingConfirmAction = null;
}

/* ==========================================================================
   8. Student Management (CRUD Operations)
   ========================================================================== */

/**
 * Handles Add Student and Update Student form submission.
 */
function handleStudentFormSubmit(event) {
  event.preventDefault();

  const editId = document.getElementById('student-edit-id').value.trim();
  const nameInput = document.getElementById('student-name');
  const usnInput = document.getElementById('student-usn');
  const deptSelect = document.getElementById('student-department');
  const errorEl = document.getElementById('student-form-error');

  const name = nameInput.value.trim();
  const usn = usnInput.value.trim().toUpperCase();
  const department = deptSelect.value.trim();

  // Validate required inputs
  if (!name || !usn || !department) {
    errorEl.textContent = 'Please enter the student name, USN, and select a department.';
    errorEl.hidden = false;
    return;
  }

  // Prevent duplicate USN across different student records
  const duplicateUsn = students.find(
    (student) => student.usn.toUpperCase() === usn && student.id !== editId
  );
  if (duplicateUsn) {
    errorEl.textContent = `A student with USN "${usn}" already exists (${duplicateUsn.name}).`;
    errorEl.hidden = false;
    return;
  }

  errorEl.hidden = true;

  if (editId) {
    // UPDATE existing student
    const index = students.findIndex((s) => s.id === editId);
    if (index !== -1) {
      students[index] = {
        ...students[index],
        name,
        usn,
        department,
      };
      saveStudentsToStorage();
      showToast(`Updated student record for ${name}.`, 'success');
    }
    resetStudentForm();
  } else {
    // CREATE new student
    const newStudent = {
      id: generateId('stu'),
      name,
      usn,
      department,
    };
    students.unshift(newStudent);
    saveStudentsToStorage();
    showToast(`Added ${name} (${usn}) to the roster.`, 'success');
    resetStudentForm();
  }

  syncDepartmentFilters();
  renderAllViews();
}

/**
 * Loads a student's details into the form for editing.
 */
function startEditStudent(studentId) {
  const student = students.find((s) => s.id === studentId);
  if (!student) return;

  document.getElementById('student-edit-id').value = student.id;
  document.getElementById('student-name').value = student.name;
  document.getElementById('student-usn').value = student.usn;
  document.getElementById('student-department').value = student.department;
  document.getElementById('student-form-error').hidden = true;

  document.getElementById('student-form-title').textContent = `Edit Student — ${student.usn}`;
  document.getElementById('student-submit-btn').innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
      <polyline points="17 21 17 13 7 13 7 21"></polyline>
      <polyline points="7 3 7 8 15 8"></polyline>
    </svg>
    <span>Save Changes</span>
  `;
  document.getElementById('student-cancel-btn').hidden = false;

  document.getElementById('student-name').focus();
  document.getElementById('student-form').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/**
 * Resets the Student form back to "Add New Student" mode.
 */
function resetStudentForm() {
  document.getElementById('student-form').reset();
  document.getElementById('student-edit-id').value = '';
  document.getElementById('student-form-error').hidden = true;
  document.getElementById('student-form-title').textContent = 'Add New Student';
  document.getElementById('student-submit-btn').innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <line x1="12" y1="5" x2="12" y2="19"></line>
      <line x1="5" y1="12" x2="19" y2="12"></line>
    </svg>
    <span>Add Student</span>
  `;
  document.getElementById('student-cancel-btn').hidden = true;
}

/**
 * Deletes a student and cleans up their attendance history after confirmation.
 */
function requestDeleteStudent(studentId) {
  const student = students.find((s) => s.id === studentId);
  if (!student) return;

  openConfirmModal({
    title: 'Delete Student Record',
    message: `Are you sure you want to delete ${student.name} (${student.usn})? All attendance records linked to this student will also be removed.`,
    confirmLabel: 'Delete Student',
    onConfirm: () => {
      students = students.filter((s) => s.id !== studentId);
      attendanceRecords = attendanceRecords.filter((rec) => rec.studentId !== studentId);

      saveStudentsToStorage();
      saveAttendanceToStorage();

      if (document.getElementById('student-edit-id').value === studentId) {
        resetStudentForm();
      }

      syncDepartmentFilters();
      renderAllViews();
      showToast(`Deleted ${student.name} from roster.`, 'info');
    },
  });
}

/* ==========================================================================
   9. Attendance Management (With Duplicate Prevention)
   ========================================================================== */

/**
 * Records Present or Absent for a student on a specific date.
 * Strictly prevents duplicate attendance records for the same student and date.
 */
function markStudentAttendance(studentId, date, status) {
  if (!date) {
    showToast('Please select a valid attendance date first.', 'warning');
    return;
  }

  const student = students.find((s) => s.id === studentId);
  if (!student) return;

  // Check if an attendance record already exists for this student on this date
  const existingRecord = attendanceRecords.find(
    (rec) => rec.studentId === studentId && rec.date === date
  );

  if (existingRecord) {
    // Prevent duplicate creation when the same status is clicked again
    if (existingRecord.status === status) {
      showToast(
        `Duplicate prevented: ${student.name} is already marked ${status} on ${date}.`,
        'warning'
      );
      return;
    }

    // Update the single existing record rather than inserting a duplicate row
    existingRecord.status = status;
    saveAttendanceToStorage();
    renderAllViews();
    showToast(`Updated ${student.name} to ${status} for ${date}.`, 'success');
    return;
  }

  // Create a new attendance record (guaranteed unique for studentId + date)
  attendanceRecords.push({
    id: generateId('att'),
    studentId,
    date,
    status,
  });

  saveAttendanceToStorage();
  renderAllViews();
  showToast(`Marked ${student.name} as ${status} for ${date}.`, 'success');
}

/**
 * Bulk-marks only students who do NOT yet have an entry for the selected date.
 * Skips students already recorded to guarantee zero duplicates.
 */
function markUnmarkedStudents(status) {
  const date = document.getElementById('attendance-date').value;
  if (!date) {
    showToast('Please select an attendance date first.', 'warning');
    return;
  }

  const filteredStudents = getFilteredAttendanceStudents();
  let newlyMarkedCount = 0;
  let skippedCount = 0;

  filteredStudents.forEach((student) => {
    const existing = attendanceRecords.find(
      (rec) => rec.studentId === student.id && rec.date === date
    );
    if (existing) {
      skippedCount += 1;
    } else {
      attendanceRecords.push({
        id: generateId('att'),
        studentId: student.id,
        date,
        status,
      });
      newlyMarkedCount += 1;
    }
  });

  if (newlyMarkedCount === 0) {
    showToast(
      `No unmarked students left for ${date} (${skippedCount} already recorded).`,
      'warning'
    );
    return;
  }

  saveAttendanceToStorage();
  renderAllViews();
  showToast(
    `Marked ${newlyMarkedCount} unmarked student(s) as ${status} (${skippedCount} already recorded skipped).`,
    'success'
  );
}

/**
 * Deletes a single attendance record by its ID (used from Clear button or Report Log).
 */
function deleteAttendanceRecord(recordId, requireConfirm = false) {
  const record = attendanceRecords.find((r) => r.id === recordId);
  if (!record) return;

  const student = students.find((s) => s.id === record.studentId);
  const label = student ? `${student.name} on ${record.date}` : record.date;

  const performDelete = () => {
    attendanceRecords = attendanceRecords.filter((r) => r.id !== recordId);
    saveAttendanceToStorage();
    renderAllViews();
    showToast(`Removed attendance record for ${label}.`, 'info');
  };

  if (requireConfirm) {
    openConfirmModal({
      title: 'Delete Attendance Record',
      message: `Remove the ${record.status} record for ${label}?`,
      confirmLabel: 'Delete Record',
      onConfirm: performDelete,
    });
  } else {
    performDelete();
  }
}

/**
 * Toggles an existing attendance record between Present and Absent in the Reports log.
 */
function toggleAttendanceRecordStatus(recordId) {
  const record = attendanceRecords.find((r) => r.id === recordId);
  if (!record) return;

  record.status = record.status === 'Present' ? 'Absent' : 'Present';
  saveAttendanceToStorage();
  renderAllViews();

  const student = students.find((s) => s.id === record.studentId);
  const name = student ? student.name : 'Student';
  showToast(`Updated ${name} (${record.date}) to ${record.status}.`, 'success');
}

/* ==========================================================================
   10. Filtering Helpers
   ========================================================================== */

function getFilteredStudents() {
  const query = document.getElementById('student-search').value.trim().toLowerCase();
  const dept = document.getElementById('student-dept-filter').value;

  return students.filter((student) => {
    const matchesDept = dept === 'all' || student.department === dept;
    const matchesQuery =
      !query ||
      student.name.toLowerCase().includes(query) ||
      student.usn.toLowerCase().includes(query) ||
      student.department.toLowerCase().includes(query);

    return matchesDept && matchesQuery;
  });
}

function getFilteredAttendanceStudents() {
  const query = document.getElementById('attendance-search').value.trim().toLowerCase();
  const dept = document.getElementById('attendance-dept-filter').value;

  return students.filter((student) => {
    const matchesDept = dept === 'all' || student.department === dept;
    const matchesQuery =
      !query ||
      student.name.toLowerCase().includes(query) ||
      student.usn.toLowerCase().includes(query) ||
      student.department.toLowerCase().includes(query);

    return matchesDept && matchesQuery;
  });
}

/* ==========================================================================
   11. View Renderers (Dashboard, Students, Attendance, Reports)
   ========================================================================== */

/**
 * Re-renders all UI sections to keep every dashboard metric and table in sync.
 */
function renderAllViews() {
  renderDashboard();
  renderStudentsTable();
  renderAttendanceTable();
  renderReports();
}

/**
 * Renders Dashboard KPI cards, Department breakdown, and Daily Roster Status.
 */
function renderDashboard() {
  const selectedDate = document.getElementById('dashboard-date').value || getTodayISO();
  const totalStudents = students.length;

  const dayRecords = attendanceRecords.filter((rec) => rec.date === selectedDate);
  const presentToday = dayRecords.filter((rec) => rec.status === 'Present').length;
  const absentToday = dayRecords.filter((rec) => rec.status === 'Absent').length;

  const totalMarkedAllTime = attendanceRecords.length;
  const totalPresentAllTime = attendanceRecords.filter((rec) => rec.status === 'Present').length;
  const overallPercent =
    totalMarkedAllTime > 0 ? ((totalPresentAllTime / totalMarkedAllTime) * 100).toFixed(1) : '0.0';

  document.getElementById('kpi-total-students').textContent = String(totalStudents);
  document.getElementById('kpi-present-students').textContent = String(presentToday);
  document.getElementById('kpi-absent-students').textContent = String(absentToday);
  document.getElementById('kpi-overall-percent').textContent = `${overallPercent}%`;

  const deptCount = getUniqueDepartments().length;
  document.getElementById('kpi-total-sub').textContent =
    deptCount > 0 ? `Across ${deptCount} department(s)` : 'No students registered yet';
  document.getElementById('kpi-present-sub').textContent = `Marked present on ${selectedDate}`;
  document.getElementById('kpi-absent-sub').textContent = `Marked absent on ${selectedDate}`;
  document.getElementById('kpi-overall-sub').textContent =
    totalMarkedAllTime > 0
      ? `${totalPresentAllTime} present out of ${totalMarkedAllTime} records`
      : 'No attendance recorded yet';

  // Render Department Breakdown table
  const deptBody = document.getElementById('dashboard-dept-body');
  const departments = getUniqueDepartments();

  if (departments.length === 0) {
    deptBody.innerHTML = `
      <tr>
        <td colspan="4" class="text-right" style="text-align:center; color: var(--text-muted); padding: 24px;">
          Add students to see department statistics.
        </td>
      </tr>
    `;
  } else {
    deptBody.innerHTML = departments
      .map((dept) => {
        const deptStudents = students.filter((s) => s.department === dept);
        const deptIds = new Set(deptStudents.map((s) => s.id));
        const deptRecords = attendanceRecords.filter((rec) => deptIds.has(rec.studentId));
        const deptPresent = deptRecords.filter((rec) => rec.status === 'Present').length;
        const rate = deptRecords.length > 0 ? ((deptPresent / deptRecords.length) * 100).toFixed(1) : '0.0';

        return `
          <tr>
            <td><strong>${escapeHtml(dept)}</strong></td>
            <td class="text-right tabular-nums">${deptStudents.length}</td>
            <td class="text-right tabular-nums">${deptRecords.length}</td>
            <td class="text-right tabular-nums">${rate}%</td>
          </tr>
        `;
      })
      .join('');
  }

  // Render Daily Roster Status table
  document.getElementById('dashboard-snapshot-subtitle').textContent = `Status for ${selectedDate}`;
  const snapshotBody = document.getElementById('dashboard-snapshot-body');

  if (students.length === 0) {
    snapshotBody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align:center; color: var(--text-muted); padding: 24px;">
          No students in roster yet.
        </td>
      </tr>
    `;
  } else {
    snapshotBody.innerHTML = students
      .map((student) => {
        const rec = dayRecords.find((r) => r.studentId === student.id);
        const statusMarkup = getStatusMarkup(rec ? rec.status : 'Unmarked');

        return `
          <tr>
            <td class="code-cell">${escapeHtml(student.usn)}</td>
            <td><strong>${escapeHtml(student.name)}</strong></td>
            <td>${escapeHtml(student.department)}</td>
            <td class="text-right">${statusMarkup}</td>
          </tr>
        `;
      })
      .join('');
  }
}

/**
 * Renders the Students Management table with Edit and Delete controls.
 */
function renderStudentsTable() {
  const filtered = getFilteredStudents();
  const tbody = document.getElementById('students-table-body');
  const emptyState = document.getElementById('students-empty-state');
  const countMeta = document.getElementById('student-count-meta');

  countMeta.textContent = `${filtered.length} ${filtered.length === 1 ? 'student' : 'students'}`;

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  tbody.innerHTML = filtered
    .map((student) => {
      const stats = calculateStudentStats(student.id);
      const pctClass =
        stats.total === 0 ? '' : stats.percentage >= 75 ? 'status-present' : 'status-warning';

      return `
        <tr>
          <td class="code-cell">${escapeHtml(student.usn)}</td>
          <td><strong>${escapeHtml(student.name)}</strong></td>
          <td>${escapeHtml(student.department)}</td>
          <td class="text-right tabular-nums ${pctClass}">
            ${stats.total > 0 ? stats.percentageText : '—'}
          </td>
          <td class="text-right">
            <div class="table-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-action="edit-student" data-id="${escapeHtml(student.id)}">
                Edit
              </button>
              <button type="button" class="btn btn-danger-outline btn-sm" data-action="delete-student" data-id="${escapeHtml(student.id)}">
                Delete
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

/**
 * Renders the Mark Attendance table for the chosen date.
 */
function renderAttendanceTable() {
  const selectedDate = document.getElementById('attendance-date').value || getTodayISO();
  const filtered = getFilteredAttendanceStudents();
  const tbody = document.getElementById('attendance-table-body');
  const emptyState = document.getElementById('attendance-empty-state');

  const dayRecords = attendanceRecords.filter((rec) => rec.date === selectedDate);
  const markedForRoster = students.filter((stu) =>
    dayRecords.some((rec) => rec.studentId === stu.id)
  ).length;

  document.getElementById('attendance-date-label').textContent = `Date: ${selectedDate}`;
  document.getElementById('attendance-marked-count').textContent =
    `${markedForRoster} of ${students.length} students marked`;

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  tbody.innerHTML = filtered
    .map((student) => {
      const record = dayRecords.find((rec) => rec.studentId === student.id);
      const currentStatus = record ? record.status : null;
      const presentSelected = currentStatus === 'Present' ? 'is-selected' : '';
      const absentSelected = currentStatus === 'Absent' ? 'is-selected' : '';

      return `
        <tr>
          <td class="code-cell">${escapeHtml(student.usn)}</td>
          <td><strong>${escapeHtml(student.name)}</strong></td>
          <td>${escapeHtml(student.department)}</td>
          <td>${getStatusMarkup(currentStatus)}</td>
          <td class="text-right">
            <div class="table-actions">
              <button
                type="button"
                class="btn btn-present btn-sm ${presentSelected}"
                data-action="mark-present"
                data-id="${escapeHtml(student.id)}"
                aria-pressed="${currentStatus === 'Present'}"
              >
                Present
              </button>
              <button
                type="button"
                class="btn btn-absent btn-sm ${absentSelected}"
                data-action="mark-absent"
                data-id="${escapeHtml(student.id)}"
                aria-pressed="${currentStatus === 'Absent'}"
              >
                Absent
              </button>
              ${
                record
                  ? `<button
                      type="button"
                      class="btn btn-secondary btn-sm"
                      data-action="clear-attendance"
                      data-record-id="${escapeHtml(record.id)}"
                      title="Clear recorded entry for this date"
                    >
                      Clear
                    </button>`
                  : ''
              }
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

/**
 * Renders both Attendance Report panels: Student Summary and Date-by-Date Log.
 */
function renderReports() {
  renderReportSummary();
  renderReportRecordsLog();
}

function renderReportSummary() {
  const query = document.getElementById('report-summary-search').value.trim().toLowerCase();
  const dept = document.getElementById('report-dept-filter').value;
  const tbody = document.getElementById('report-summary-body');
  const emptyState = document.getElementById('report-summary-empty');

  const filtered = students.filter((student) => {
    const matchesDept = dept === 'all' || student.department === dept;
    const matchesQuery =
      !query ||
      student.name.toLowerCase().includes(query) ||
      student.usn.toLowerCase().includes(query);
    return matchesDept && matchesQuery;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  tbody.innerHTML = filtered
    .map((student) => {
      const stats = calculateStudentStats(student.id);

      let standingHtml = `<span class="status-label status-unmarked">No Records</span>`;
      if (stats.total > 0 && stats.percentage >= 75) {
        standingHtml = `<span class="status-label status-present">Good (&ge;75%)</span>`;
      } else if (stats.total > 0) {
        standingHtml = `<span class="status-label status-warning">Low (&lt;75%)</span>`;
      }

      return `
        <tr>
          <td class="code-cell">${escapeHtml(student.usn)}</td>
          <td><strong>${escapeHtml(student.name)}</strong></td>
          <td>${escapeHtml(student.department)}</td>
          <td class="text-right tabular-nums">${stats.total}</td>
          <td class="text-right tabular-nums status-present">${stats.present}</td>
          <td class="text-right tabular-nums status-absent">${stats.absent}</td>
          <td class="text-right tabular-nums"><strong>${stats.percentageText}</strong></td>
          <td class="text-right">${standingHtml}</td>
        </tr>
      `;
    })
    .join('');
}

function renderReportRecordsLog() {
  const query = document.getElementById('report-records-search').value.trim().toLowerCase();
  const filterDate = document.getElementById('report-records-date').value;
  const filterStatus = document.getElementById('report-records-status').value;

  const tbody = document.getElementById('report-records-body');
  const emptyState = document.getElementById('report-records-empty');

  // Map student info onto attendance records and sort newest date first
  const enriched = attendanceRecords
    .map((rec) => {
      const student = students.find((s) => s.id === rec.studentId);
      if (!student) return null;
      return {
        ...rec,
        studentName: student.name,
        studentUsn: student.usn,
        department: student.department,
      };
    })
    .filter(Boolean)
    .filter((item) => {
      const matchesQuery =
        !query ||
        item.studentName.toLowerCase().includes(query) ||
        item.studentUsn.toLowerCase().includes(query);
      const matchesDate = !filterDate || item.date === filterDate;
      const matchesStatus = filterStatus === 'all' || item.status === filterStatus;
      return matchesQuery && matchesDate && matchesStatus;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || a.studentUsn.localeCompare(b.studentUsn));

  if (enriched.length === 0) {
    tbody.innerHTML = '';
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  tbody.innerHTML = enriched
    .map((item) => {
      return `
        <tr>
          <td class="code-cell">${escapeHtml(item.date)}</td>
          <td class="code-cell">${escapeHtml(item.studentUsn)}</td>
          <td><strong>${escapeHtml(item.studentName)}</strong></td>
          <td>${escapeHtml(item.department)}</td>
          <td>${getStatusMarkup(item.status)}</td>
          <td class="text-right">
            <div class="table-actions">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-action="toggle-record"
                data-record-id="${escapeHtml(item.id)}"
              >
                Switch Status
              </button>
              <button
                type="button"
                class="btn btn-danger-outline btn-sm"
                data-action="delete-record"
                data-record-id="${escapeHtml(item.id)}"
              >
                Delete
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

/* ==========================================================================
   12. CSV Export Helper (Client-Side Download)
   ========================================================================== */

function exportReportsCsv() {
  let csvRows = [];
  let filename = '';

  if (activeReportTab === 'summary') {
    filename = `student_attendance_summary_${getTodayISO()}.csv`;
    csvRows.push(['USN', 'Student Name', 'Department', 'Total Classes', 'Present', 'Absent', 'Attendance %']);

    students.forEach((student) => {
      const stats = calculateStudentStats(student.id);
      csvRows.push([
        student.usn,
        student.name,
        student.department,
        stats.total,
        stats.present,
        stats.absent,
        stats.percentageText,
      ]);
    });
  } else {
    filename = `attendance_records_log_${getTodayISO()}.csv`;
    csvRows.push(['Date', 'USN', 'Student Name', 'Department', 'Status']);

    const sorted = [...attendanceRecords].sort((a, b) => b.date.localeCompare(a.date));
    sorted.forEach((rec) => {
      const student = students.find((s) => s.id === rec.studentId);
      if (!student) return;
      csvRows.push([rec.date, student.usn, student.name, student.department, rec.status]);
    });
  }

  if (csvRows.length <= 1) {
    showToast('No records available to export.', 'warning');
    return;
  }

  const csvContent = csvRows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  showToast(`Exported ${filename}`, 'success');
}

/* ==========================================================================
   13. Event Listeners & Application Initialization
   ========================================================================== */

function setupEventListeners() {
  // Sidebar navigation links
  document.querySelectorAll('.nav-link').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchView(btn.dataset.view);
    });
  });

  // Mobile drawer open/close
  document.getElementById('mobile-menu-btn').addEventListener('click', openMobileSidebar);
  document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);

  // Topbar primary action button
  document.getElementById('topbar-primary-btn').addEventListener('click', () => {
    if (activeView === 'attendance') {
      switchView('reports');
    } else {
      switchView('attendance');
    }
  });

  // Dashboard shortcuts & date picker
  document.getElementById('dashboard-date').addEventListener('change', renderDashboard);
  document.getElementById('dashboard-goto-mark-btn').addEventListener('click', () => {
    const dashDate = document.getElementById('dashboard-date').value;
    if (dashDate) {
      document.getElementById('attendance-date').value = dashDate;
    }
    switchView('attendance');
  });

  // Student form & search/filter controls
  document.getElementById('student-form').addEventListener('submit', handleStudentFormSubmit);
  document.getElementById('student-cancel-btn').addEventListener('click', resetStudentForm);
  document.getElementById('student-search').addEventListener('input', renderStudentsTable);
  document.getElementById('student-dept-filter').addEventListener('change', renderStudentsTable);

  // Delegated Edit / Delete buttons inside Students table
  document.getElementById('students-table-body').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const { action, id } = button.dataset;
    if (action === 'edit-student') {
      startEditStudent(id);
    } else if (action === 'delete-student') {
      requestDeleteStudent(id);
    }
  });

  // Attendance view controls
  document.getElementById('attendance-date').addEventListener('change', renderAttendanceTable);
  document.getElementById('attendance-search').addEventListener('input', renderAttendanceTable);
  document.getElementById('attendance-dept-filter').addEventListener('change', renderAttendanceTable);
  document.getElementById('mark-all-present-btn').addEventListener('click', () => {
    markUnmarkedStudents('Present');
  });
  document.getElementById('mark-all-absent-btn').addEventListener('click', () => {
    markUnmarkedStudents('Absent');
  });
  document.getElementById('attendance-add-student-btn').addEventListener('click', () => {
    switchView('students');
  });

  // Delegated Present / Absent / Clear buttons inside Attendance table
  document.getElementById('attendance-table-body').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const date = document.getElementById('attendance-date').value;
    const { action, id, recordId } = button.dataset;

    if (action === 'mark-present') {
      markStudentAttendance(id, date, 'Present');
    } else if (action === 'mark-absent') {
      markStudentAttendance(id, date, 'Absent');
    } else if (action === 'clear-attendance') {
      deleteAttendanceRecord(recordId, false);
    }
  });

  // Report tabs switching
  document.querySelectorAll('[data-report-tab]').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      activeReportTab = tabBtn.dataset.reportTab;

      document.querySelectorAll('[data-report-tab]').forEach((btn) => {
        const isCurrent = btn.dataset.reportTab === activeReportTab;
        btn.classList.toggle('is-active', isCurrent);
        btn.setAttribute('aria-selected', String(isCurrent));
      });

      document.getElementById('report-panel-summary').hidden = activeReportTab !== 'summary';
      document.getElementById('report-panel-records').hidden = activeReportTab !== 'records';
    });
  });

  // Report filters & CSV export
  document.getElementById('report-summary-search').addEventListener('input', renderReportSummary);
  document.getElementById('report-dept-filter').addEventListener('change', renderReportSummary);
  document.getElementById('report-records-search').addEventListener('input', renderReportRecordsLog);
  document.getElementById('report-records-date').addEventListener('change', renderReportRecordsLog);
  document.getElementById('report-records-status').addEventListener('change', renderReportRecordsLog);
  document.getElementById('report-clear-filters-btn').addEventListener('click', () => {
    document.getElementById('report-records-search').value = '';
    document.getElementById('report-records-date').value = '';
    document.getElementById('report-records-status').value = 'all';
    renderReportRecordsLog();
  });
  document.getElementById('export-csv-btn').addEventListener('click', exportReportsCsv);

  // Delegated Update / Delete actions in Detailed Attendance Log
  document.getElementById('report-records-body').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const { action, recordId } = button.dataset;
    if (action === 'toggle-record') {
      toggleAttendanceRecordStatus(recordId);
    } else if (action === 'delete-record') {
      deleteAttendanceRecord(recordId, true);
    }
  });

  // Confirmation modal handlers
  document.getElementById('confirm-cancel-btn').addEventListener('click', closeConfirmModal);
  document.getElementById('confirm-ok-btn').addEventListener('click', () => {
    if (typeof pendingConfirmAction === 'function') {
      pendingConfirmAction();
    }
    closeConfirmModal();
  });
  document.getElementById('confirm-modal').addEventListener('click', (event) => {
    if (event.target.id === 'confirm-modal') {
      closeConfirmModal();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !document.getElementById('confirm-modal').hidden) {
      closeConfirmModal();
    }
  });
}

/**
 * Bootstraps the application once the DOM is ready.
 */
function initApp() {
  const today = getTodayISO();
  document.getElementById('dashboard-date').value = today;
  document.getElementById('attendance-date').value = today;

  loadFromStorage();
  syncDepartmentFilters();
  setupEventListeners();
  renderAllViews();
}

document.addEventListener('DOMContentLoaded', initApp);
