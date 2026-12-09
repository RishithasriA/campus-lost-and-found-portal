# Postman API Testing Evidence

Set `baseUrl` to `http://localhost:3000`.

The included Postman collection contains requests for:
1. GET all items
2. GET lost items
3. GET found items
4. Search items
5. GET category-filtered items
6. GET summary statistics
7. POST create item
8. GET item by ID
9. PUT update item status
10. DELETE item
11. GET missing item (404 test)
12. POST invalid item (400 test)

## How to record evidence
1. Start the server using `npm start`.
2. Import `CampusLostFound.postman_collection.json`.
3. Run the collection.
4. Capture a screenshot of the Collection Runner summary.
5. Save screenshots or export the run result as `Postman Test Evidence`.
6. Add screenshots to this project folder before final submission.
