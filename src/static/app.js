document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activitySelect.replaceChildren(activitySelect.options[0]);

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p class="activity-availability"><strong>Availability:</strong> ${spotsLeft} spots left</p>
        `;

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants";

        const participantsHeading = document.createElement("h5");
        participantsHeading.textContent = "Participants";
        participantsSection.appendChild(participantsHeading);

        const participantsList = document.createElement("ul");
        details.participants.forEach((email) => {
          const participant = document.createElement("li");
          participant.className = "participant-row";
          participant.dataset.email = email;

          const participantEmail = document.createElement("span");
          participantEmail.textContent = email;
          participant.appendChild(participantEmail);

          const deleteButton = document.createElement("button");
          deleteButton.type = "button";
          deleteButton.className = "delete-participant";
          deleteButton.setAttribute("aria-label", `Unregister ${email} from ${name}`);
          deleteButton.title = "Unregister participant";

          const deleteIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          deleteIcon.setAttribute("viewBox", "0 0 24 24");
          deleteIcon.setAttribute("aria-hidden", "true");
          deleteIcon.setAttribute("focusable", "false");
          const deletePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
          deletePath.setAttribute(
            "d",
            "M3 6h18M8 6V4h8v2m-11 0 1 14h12l1-14M10 10v6m4-6v6"
          );
          deletePath.setAttribute("fill", "none");
          deletePath.setAttribute("stroke", "currentColor");
          deletePath.setAttribute("stroke-width", "1.8");
          deletePath.setAttribute("stroke-linecap", "round");
          deletePath.setAttribute("stroke-linejoin", "round");
          deleteIcon.appendChild(deletePath);
          deleteButton.appendChild(deleteIcon);

          deleteButton.addEventListener("click", async () => {
            const matchingParticipants = [...participantsList.querySelectorAll(".participant-row")]
              .filter((entry) => entry.dataset.email === email);
            matchingParticipants.forEach((entry) => {
              entry.querySelector("button").disabled = true;
            });

            try {
              const response = await fetch(
                `/activities/${encodeURIComponent(name)}/participants?email=${encodeURIComponent(email)}`,
                { method: "DELETE" }
              );
              const result = await response.json();

              if (!response.ok) {
                throw new Error(result.detail || "Failed to unregister participant.");
              }

              matchingParticipants.forEach((entry) => entry.remove());
              details.participants = details.participants.filter(
                (participantEmail) => participantEmail !== email
              );

              const availability = activityCard.querySelector(".activity-availability");
              const spotsLeft = details.max_participants - details.participants.length;
              availability.innerHTML = `<strong>Availability:</strong> ${spotsLeft} spots left`;

              if (!participantsList.querySelector(".participant-row")) {
                const emptyMessage = document.createElement("li");
                emptyMessage.className = "participant-empty";
                emptyMessage.textContent = "No participants yet";
                participantsList.appendChild(emptyMessage);
              }
            } catch (error) {
              messageDiv.textContent = error instanceof Error
                ? error.message
                : "Failed to unregister participant.";
              messageDiv.className = "error";
              messageDiv.classList.remove("hidden");
              console.error("Error unregistering participant:", error);
              matchingParticipants.forEach((entry) => {
                entry.querySelector("button").disabled = false;
              });
            }
          });

          participant.appendChild(deleteButton);
          participantsList.appendChild(participant);
        });
        if (details.participants.length === 0) {
          const emptyMessage = document.createElement("li");
          emptyMessage.className = "participant-empty";
          emptyMessage.textContent = "No participants yet";
          participantsList.appendChild(emptyMessage);
        }
        participantsSection.appendChild(participantsList);
        activityCard.appendChild(participantsSection);

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
