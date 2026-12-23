function changeTitle() {
    let titles = ["@n", "@na", "@nat", "@natt", "@natta", "@nattap", "@nattapa", "@nattapat", "@nattapat2", "@nattapat28", "@nattapat287", "@nattapat2871", "@nattapat287", "@nattapat28", "@nattapat2", "@nattapat", "@nattapa", "@nattap", "@natta", "@natt", "@nat", "@na", "@n", "@"];
    let index = 0;
    setInterval(() => {
        document.title = titles[index];
        index = (index + 1) % titles.length;
    }, 250); 
}