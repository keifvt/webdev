import { dataService } from './data.js';

document.addEventListener("DOMContentLoaded", () => {
    let currentCourseId = null;
    let currentCourse = null;
    let allTasks = [];

    // --- Get DOM Elements ---
    const courseNameTitle = document.getElementById("course-name-title");
    const courseInstructor = document.getElementById("course-instructor");
    const courseSchedule = document.getElementById("course-schedule");
    const courseLocation = document.getElementById("course-location");
    const taskListContainer = document.getElementById("task-list-container");
    const taskFilterStatus = document.getElementById("task-filter-status");
    const infoCard = document.querySelector(".course-info-card");
    const tabLinks = document.querySelectorAll(".tab-link");

    // --- Task Modal Elements ---
    const addTaskModal = document.getElementById("add-task-modal");
    const taskForm = document.getElementById("new-task-form");
    const hiddenTaskCourseInput = document.getElementById("task-course");
    const addTaskForCourseBtn = document.getElementById("add-task-for-course");
    const closeModalBtn = addTaskModal?.querySelector(".btn-close-modal");
    const cancelBtn = addTaskModal?.querySelector(".form-actions .btn-secondary");

    function init() {
        // 1. Get Course ID from URL
        const params = new URLSearchParams(window.location.search);
        currentCourseId = parseInt(params.get('id'));
        if (!currentCourseId) {
            courseNameTitle.textContent = "Course not found";
            return;
        }

        // 2. Load Data
        currentCourse = dataService.getCourseById(currentCourseId);
        allTasks = dataService.getAllTasks();

        if (!currentCourse) {
            courseNameTitle.textContent = "Course not found";
            return;
        }

        // 3. Render Static Details
        renderCourseDetails();
        
        // 4. Render Dynamic Content (Tasks)
        renderFilteredTasks();
        
        // 5. Add Event Listeners
        taskFilterStatus.addEventListener("change", renderFilteredTasks);
        tabLinks.forEach(link => link.addEventListener("click", handleTabClick));

        // --- Task Modal Listeners ---
        addTaskForCourseBtn.addEventListener("click", openTaskModal);
        taskForm.addEventListener("submit", handleTaskFormSubmit);
        closeModalBtn.addEventListener("click", closeModal);
        cancelBtn.addEventListener("click", closeModal);
    }

    function renderCourseDetails() {
        courseNameTitle.textContent = currentCourse.name;
        courseInstructor.textContent = currentCourse.professor || "Not set";
        
        // Set accent colors
        document.documentElement.style.setProperty('--course-color', currentCourse.color);

        // Format Schedule & Location (from your image)
        const scheduleText = currentCourse.schedules.map(s => 
            `${s.day} ${s.startTime} - ${s.endTime}`
        ).join(', ');
        const locationText = currentCourse.schedules.map(s => s.room).find(r => r) || "Not set";
        
        courseSchedule.textContent = scheduleText || "Not set";
        courseLocation.textContent = locationText;
    }

    function renderFilteredTasks() {
        const filter = taskFilterStatus.value; // "ongoing" or "completed"
        
        const courseTasks = allTasks.filter(task => task.courseId === currentCourseId);
        
        let tasksToRender = [];
        if (filter === 'ongoing') {
            tasksToRender = courseTasks.filter(t => t.status !== 'completed');
        } else {
            tasksToRender = courseTasks.filter(t => t.status === 'completed');
        }
        
        // Sort by due date
        tasksToRender.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
        
        taskListContainer.innerHTML = ""; // Clear list
        
        if (tasksToRender.length === 0) {
            const message = filter === 'ongoing' ? "No tasks to accomplish" : "No completed tasks";
            taskListContainer.innerHTML = `<div class="no-tasks-message">${message}</div>`;
            return;
        }
        
        tasksToRender.forEach(task => {
            // We re-use the HTML structure from tasks.js
            const taskCardHTML = createTaskCardHTML(task, currentCourse);
            taskListContainer.insertAdjacentHTML("beforeend", taskCardHTML);
        });
    }

    // --- Task Modal Functions ---
    function openTaskModal() {
        taskForm.reset();
        // Set the hidden course ID input to this course!
        hiddenTaskCourseInput.value = currentCourseId; 
        document.getElementById("modal-title").textContent = "New Task";
        addTaskModal.classList.add("active");
    }

    function closeModal() {
        addTaskModal.classList.remove("active");
    }

    function handleTaskFormSubmit(e) {
        e.preventDefault();
        
        const taskData = {
            id: Date.now(),
            name: document.getElementById("task-name").value.trim(),
            courseId: parseInt(hiddenTaskCourseInput.value), // Get the pre-set ID
            dueDate: document.getElementById("task-due-date").value,
            priority: document.getElementById("task-priority").value,
            status: "todo"
        };

        if (!taskData.name || !taskData.dueDate) {
            alert("Please fill in all fields.");
            return;
        }

        dataService.saveTask(taskData);
        allTasks = dataService.getAllTasks(); // Re-fetch tasks
        renderFilteredTasks(); // Re-render the list
        closeModal();
    }

    // --- Tab Switching ---
    function handleTabClick(e) {
        e.preventDefault();
        
        // Remove active class from all links and panes
        tabLinks.forEach(link => link.classList.remove("active"));
        document.querySelectorAll(".tab-pane").forEach(pane => pane.classList.remove("active"));
        
        // Add active class to clicked link
        const tabLink = e.target;
        tabLink.classList.add("active");
        
        // Show the corresponding pane
        const tabId = tabLink.dataset.tab;
        const targetPane = document.getElementById(`tab-${tabId}`);
        if (targetPane) {
            targetPane.classList.add("active");
        }
    }

    // --- Utility: Create Task Card ---
    // This function is copied from your tasks.js
    function createTaskCardHTML(task, course) {
        const displayStatus = task.status;
        const isCompleted = task.status === 'completed';

        let formattedDate = `Due: ${task.dueDate}`;
        if (isCompleted) {
            formattedDate = `Completed`;
        }
        
        const cardStyle = `style="background-color: ${course.color}33;"`;

        return `
            <article class="task-card" data-task-id="${task.id}" ${!isCompleted ? cardStyle : ''}>
                <input type="checkbox" 
                       class="task-complete-checkbox" 
                       data-task-id="${task.id}" 
                       ${isCompleted ? 'checked' : ''}>
                
                <h3>${task.name}</h3>

                <div class="task-card-buttons">
                    <button class="btn-edit-task" data-task-id="${task.id}" aria-label="Edit task">&#9998;</button>
                    <button class="btn-delete-task" data-task-id="${task.id}" aria-label="Delete task">&times;</button>
                </div>

                <span class="task-subject" style="color: ${course.color};">
                    ${course.name}
                </span>
                <span class="task-due-date">${formattedDate}</span>
                ${(displayStatus !== 'completed') ? `<span class="task-priority ${task.priority}">${task.priority}</span>` : ''}
            </article>
        `;
    }

    init(); // Run the app
});