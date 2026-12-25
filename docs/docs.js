// docs.js -- guide search filter + active sidebar highlighting. No dependencies;
// the guide stays fully readable with JavaScript off.
(function () {
  "use strict";

  var input = document.getElementById("guide-search");
  var status = document.getElementById("search-status");
  var sections = Array.prototype.slice.call(document.querySelectorAll("main section[id]"));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".sidebar nav a[href^='#']"));

  function targetId(link) {
    return link.getAttribute("href").slice(1);
  }

  function sectionFor(id) {
    var el = document.getElementById(id);
    if (!el) return null;
    return el.closest("section") || el;
  }

  function applySearch() {
    var q = (input.value || "").trim().toLowerCase();
    var visibleSections = 0;

    sections.forEach(function (section) {
      var show = !q || section.textContent.toLowerCase().indexOf(q) !== -1;
      section.classList.toggle("is-hidden", !show);
      if (show) visibleSections++;
    });

    navLinks.forEach(function (link) {
      var section = sectionFor(targetId(link));
      var heading = section ? section.textContent.toLowerCase() : "";
      var match = !q || (link.textContent.toLowerCase().indexOf(q) !== -1) || heading.indexOf(q) !== -1;
      // A subsection link stays visible only while its parent section is visible
      // and the query hits the link itself or anywhere in that section.
      var parentVisible = section ? !section.classList.contains("is-hidden") : false;
      link.classList.toggle("match-hidden", !(match && parentVisible));
    });

    if (status) {
      if (!q) {
        status.textContent = "";
      } else if (visibleSections === 0) {
        status.textContent = "No sections match. Try different words.";
      } else {
        status.textContent = visibleSections + (visibleSections === 1 ? " section" : " sections") + " match \"" + input.value.trim() + "\".";
      }
    }
  }

  if (input) {
    input.addEventListener("input", applySearch);
    input.addEventListener("search", applySearch);
  }

  // Highlight the sidebar entry for the section currently in view.
  if ("IntersectionObserver" in window) {
    var byId = {};
    navLinks.forEach(function (link) { byId[targetId(link)] = link; });

    function setActive(id) {
      navLinks.forEach(function (link) { link.classList.remove("active"); });
      var link = byId[id];
      if (link) link.classList.add("active");
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: "-30% 0px -60% 0px" });

    sections.forEach(function (section) {
      observer.observe(section);
      // Subsection headings/cards get their own sidebar entry.
      section.querySelectorAll("[id]").forEach(function (el) {
        if (byId[el.id]) observer.observe(el);
      });
    });

    navLinks.forEach(function (link) {
      link.addEventListener("click", function () { setActive(targetId(link)); });
    });
  }
})();
