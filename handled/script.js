"use strict";

const inquiryEmail = "itsisaaclee@gmail.com";
// Set the public submission and checkout URLs to enable online ordering.
const formEndpoint = "";
const packages = {
  invite: { label: "Custom Invite", price: "$30", turnaround: "24 hours", checkout: "" },
  event: { label: "Full Event Package", price: "$195", turnaround: "48 hours", checkout: "" },
  video: { label: "Photo Video Package", price: "$350", turnaround: "72 hours", checkout: "" },
  photo: { label: "Photography", price: "Quote", photography: true },
};

const form = document.querySelector("#intake");
const choice = document.querySelector("#package-choice");
const details = document.querySelector("#details");
const detailsLabel = document.querySelector("#details-label");
const mode = document.querySelector("#order-mode");
const button = document.querySelector("#submit-button");
const feedback = document.querySelector("#feedback");
const nextLink = document.querySelector("#next-link");
const photoOptions = document.querySelector("#photo-options");

for (const link of document.querySelectorAll(".photo-package")) {
  const value = link.dataset.package;
  const label = link.querySelector("strong").textContent;
  const price = link.querySelector(".photo-package-price").textContent;
  packages[value] = { label, price, photography: true };
  photoOptions.append(new Option(`${label} · ${price}`, value));
}

let sending = false;
let draftReference = "";

function updateForm() {
  if (!sending) button.disabled = false;
  const selected = packages[choice.value];
  const photography = selected?.photography;
  detailsLabel.textContent = photography ? "Where and when is the shoot?" : "What’s it for?";
  details.placeholder = photography
    ? "Share the location, preferred date, and type of shoot."
    : "Tell me the occasion, date, and anything you want included.";
  button.textContent = !formEndpoint || (!photography && !selected?.checkout)
    ? "Prepare email inquiry"
    : photography ? "Request availability" : "Save details and continue";
  mode.hidden = Boolean(formEndpoint && (photography || selected?.checkout));
  feedback.textContent = "";
  nextLink.hidden = true;
  nextLink.removeAttribute("href");
  draftReference = "";
}

for (const link of document.querySelectorAll("[data-package]")) {
  link.addEventListener("click", (event) => {
    if (sending) {
      event.preventDefault();
      return;
    }
    choice.value = link.dataset.package;
    updateForm();
  });
}
form.addEventListener("input", updateForm);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (sending) return;

  const selected = packages[choice.value];
  if (!selected) return;
  if (!details.value.trim()) {
    details.focus();
    feedback.textContent = "Tell me a little about what you need.";
    return;
  }

  const photography = selected.photography;
  if (!formEndpoint || (!photography && !selected.checkout)) {
    const fields = new FormData(form);
    const subject = `HANDLED inquiry · ${selected.label}`;
    const body = [
      `Package: ${selected.label} (${selected.price})`,
      `Email: ${fields.get("email")}`,
      `Details: ${details.value.trim()}`,
      `Photos or references: ${fields.get("materials") || "None supplied"}`,
    ].join("\r\n\r\n");
    nextLink.href = `mailto:${inquiryEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    nextLink.textContent = "Open email draft";
    nextLink.hidden = false;
    feedback.textContent = "Your inquiry is ready. Open it in your email app and send when you’re ready.";
    nextLink.focus();
    return;
  }

  draftReference ||= crypto.randomUUID();
  const request = new FormData(form);
  request.set("package", selected.label);
  request.set("reference", draftReference);
  request.set("price", selected.price);

  sending = true;
  const fields = [...form.elements];
  fields.forEach((field) => { field.disabled = true; });
  feedback.textContent = "Saving your details…";

  try {
    const response = await fetch(formEndpoint, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: request,
    });
    if (!response.ok) throw new Error("Submission failed");

    if (photography) {
      form.reset();
      updateForm();
      feedback.textContent = "Your photography inquiry was sent. I’ll reply by email.";
      return;
    }

    const checkout = new URL(selected.checkout);
    checkout.searchParams.set("client_reference_id", draftReference);
    nextLink.href = checkout.href;
    nextLink.textContent = `Pay ${selected.price}`;
    nextLink.hidden = false;
    feedback.textContent = "Your details are saved. Pay to place the order.";
    nextLink.focus();
  } catch {
    feedback.textContent = "I couldn’t save your details. They’re still here. Please try again.";
  } finally {
    sending = false;
    fields.forEach((field) => { field.disabled = false; });
    if (!nextLink.hidden) button.disabled = true;
  }
});
