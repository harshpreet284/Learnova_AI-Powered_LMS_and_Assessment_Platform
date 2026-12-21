import { apiRequest } from "./api";

export function getTeachingCourses() {
  return apiRequest("/courses/teaching/me", {
    method: "GET",
  });
}

export function getCourseById(courseId) {
  return apiRequest(`/courses/${courseId}`, {
    method: "GET",
  });
}

export function createCourse({ title, description }) {
  return apiRequest("/courses", {
    method: "POST",
    body: JSON.stringify({ title, description }),
  });
}

export function updateCourse(courseId, { title, description }) {
  return apiRequest(`/courses/${courseId}`, {
    method: "PUT",
    body: JSON.stringify({ title, description }),
  });
}

export function setCoursePublished(courseId, published) {
  return apiRequest(`/courses/${courseId}/publish`, {
    method: "PATCH",
    body: JSON.stringify({ published }),
  });
}
